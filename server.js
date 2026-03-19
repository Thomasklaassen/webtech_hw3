const express = require('express');
const path = require('path');
const app = express();
const port = 8002;

app.use(express.static(path.join(__dirname, 'public')));
// Define a route for GET requests to the root URL


app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/history', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'history.html'));
});

app.get('/players', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'players.html'));
});

app.get('/football', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'football.html'));
});

app.get('/results', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'results.html'));
});


// Start the server
app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
}); 