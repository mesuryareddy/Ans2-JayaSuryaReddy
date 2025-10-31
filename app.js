/******************************************************************************
*** 
*  ITE5315 – Assignment 2 
*  I declare that this assignment is my own work in accordance with Humber Academic Policy.   
*  No part of this assignment has been copied manually or electronically from any other source 
*  (including web sites) or distributed to other students. 
*  
*  Name: Jaya Surya Reddy Jambula       Student ID: N01719792       Date: October 29, 2025 
* 
******************************************************************************
**/

// Import Express framework to create the web server
const express = require('express');

// Import Node.js path module for handling file/directory paths
const path = require('path');
const fs = require('fs');
const { engine } = require('express-handlebars');
const { body, query, validationResult } = require('express-validator');
const zlib = require('zlib');

const PAGE_SIZE = 50;




// Create an instance of Express application
const app = express();
const port = process.env.PORT || 3000;

// Configure Handlebars as the template engine
app.engine('hbs', engine({
  extname: '.hbs',                             
  defaultLayout: 'main',                        
  layoutsDir: path.join(__dirname, 'views', 'layouts'),   
  partialsDir: path.join(__dirname, 'views', 'partials'),
  helpers: {
  fixName: (name) => {
    // Return "N/A" if name is missing or empty
    return name && name.trim() ? name.trim() : 'N/A';
  },
  highlightEmpty: (name) => {
    // Add a CSS class if name is missing
    return (name && name.trim()) ? '' : 'class="empty-name"';
  },
  increment: (value) => parseInt(value) + 1,
  decrement: (value) => parseInt(value) - 1
} 
}));

// Set Handlebars as the view engine
app.set('view engine', 'hbs');

// Explicitly set the views directory
app.set('views', path.join(__dirname, 'views'));

// Serve static files (CSS, images, JS) from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

// Load data
let data = [];
try {
  const compressed = fs.readFileSync(path.join(__dirname, 'public', 'airbnb_with_photos.json.gz'));
  const decompressed = zlib.gunzipSync(compressed).toString();
  data = JSON.parse(decompressed);
  console.log('✅ Loaded compressed JSON data successfully');
} catch (e) {
  console.error('Failed to load compressed JSON:', e);
}

// Route: Home page - renders 'index.hbs' using 'main.hbs' layout
app.get('/', function(req, res) {
  res.render('index', { title: 'Express' });
});

// Route: /users - sends plain text response (not using template)
app.get('/users', function(req, res) {
  res.send('respond with a resource');
});

// ---------- Step 7: Assignment 1 Routes (Handlebars) ----------

// /data → All data in table
app.get('/data', (req, res) => {
  res.render('data', { title: 'All Airbnb Data', records: data });
});

// /data/:index → Single record by index
app.get('/data/:index', (req, res) => {
  const index = parseInt(req.params.index);
  if (index >= 0 && index < data.length) {
    res.render('dataIndex', { title: 'Property Details', record: data[index] });
  } else {
    res.status(404).render('error', { title: 'Error', message: 'Record not found' });
  }
});

// Search by ID (Form)
app.get('/search/ID', (req, res) => {
  res.render('searchIdForm', { title: 'Search by Property ID' });
});

// Search by ID (Result) – with validation

app.get('/search/result', 
  [ query('id').trim().notEmpty().withMessage('Property ID is required').escape() ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('searchIdForm', { 
        title: 'Search by Property ID', 
        errors: errors.array() 
      });
    }

    const propertyId = req.query.id;
    const property = data.find(p => String(p.id) === String(propertyId));

    res.render('searchIdResult', { 
      title: 'Search Result', 
      property, 
      searchId: propertyId 
    });
  }
);


// Search by Name (Form)
app.get('/search/namesearch', (req, res) => {
  res.render('searchNameForm', { title: 'Search by Name' });
});

// Search by Name (Result)
app.get('/search/nameresult',
  [ query('name').trim().notEmpty().withMessage('Name is required').escape() ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('searchNameForm', { 
        title: 'Search by Name', 
        errors: errors.array() 
      });
    }

    const name = req.query.name.toLowerCase();
    const matches = data.filter(p => 
      p.NAME && p.NAME.toLowerCase().includes(name)
    );

    res.render('searchNameResult', { 
      title: 'Name Search Results', 
      matches, 
      searchName: req.query.name 
    });
  }
);


// step 8
app.get('/viewData', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const PAGE_SIZE = 50;

  const startIndex = (page - 1) * PAGE_SIZE;
  const endIndex = startIndex + PAGE_SIZE;

  const paginatedData = data.slice(startIndex, endIndex);

  const totalPages = Math.ceil(data.length / PAGE_SIZE);

  res.render('viewData', {
    title: 'All Listings',
    records: paginatedData,
    currentPage: page,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  });
});


// ---------- Step 9: /viewData/clean ----------
app.get('/viewData/clean', (req, res) => {
  const clean = data.filter(r => r.NAME && r.NAME.trim());
  const page = parseInt(req.query.page) || 1;
  const PAGE_SIZE = 50;

  const startIndex = (page - 1) * PAGE_SIZE;
  const endIndex = startIndex + PAGE_SIZE;

  const paginatedData = clean.slice(startIndex, endIndex);
  const totalPages = Math.ceil(clean.length / PAGE_SIZE);

  res.render('viewData', {
    title: 'Clean Data',
    records: paginatedData,
    currentPage: page,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  });
});


// ---------- Step 11: Price Range ----------
app.get('/viewData/price', (req, res) => {
  res.render('priceForm', { title: 'Price Range Search' });
});

app.post('/viewData/price',
  [
    body('min').isNumeric().toInt().withMessage('Min price must be numeric'),
    body('max').isNumeric().toInt().withMessage('Max price must be numeric')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('priceForm', { title: 'Search', errors: errors.array(), data: req.body });
    }
    const { min, max } = req.body;
    const filtered = data.filter(r => {
      const price = parseFloat(r.price.replace('$', '').trim());
      return price >= min && price <= max;
    });
    res.render('priceResults', { title: 'Price Results', records: filtered, min, max });
  }
);

// 404 Error Handler 
// Catches all unmatched routes and renders error.hbs
app.use(function(req, res) {
  res.status(404).render('error', { 
    title: 'Error', 
    message: 'Wrong Route' 
  });
});

// Start the server and listen on the specified port
app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
});