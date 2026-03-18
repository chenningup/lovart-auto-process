const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const configPath = path.join(__dirname, 'config.json');

function readConfig() {
  const raw = fs.readFileSync(configPath, 'utf8');
  return JSON.parse(raw);
}

function writeConfig(config) {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

app.get('/api/promptCategories', (req, res) => {
  try {
    const config = readConfig();
    res.json(config.promptCategories || {});
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to read config' });
  }
});

app.get('/api/promptCategories/:key', (req, res) => {
  try {
    const config = readConfig();
    const { key } = req.params;
    const val = config.promptCategories?.[key];
    if (typeof val === 'undefined') {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({ [key]: val });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to read config' });
  }
});

app.post('/api/promptCategories', (req, res) => {
  try {
    const { key, value } = req.body;
    if (!key || !value) {
      return res.status(400).json({ error: 'Key and value required' });
    }

    const config = readConfig();
    config.promptCategories = config.promptCategories || {};

    if (Object.prototype.hasOwnProperty.call(config.promptCategories, key)) {
      return res.status(409).json({ error: 'Category already exists' });
    }

    config.promptCategories[key] = value;
    writeConfig(config);

    res.json({ message: 'Category added' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update config' });
  }
});

app.put('/api/promptCategories/:key', (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    if (typeof value === 'undefined' || value === null) {
      return res.status(400).json({ error: 'Value required' });
    }

    const config = readConfig();
    if (!config.promptCategories || !Object.prototype.hasOwnProperty.call(config.promptCategories, key)) {
      return res.status(404).json({ error: 'Category not found' });
    }

    config.promptCategories[key] = value;
    writeConfig(config);

    res.json({ message: 'Category updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update config' });
  }
});

app.delete('/api/promptCategories/:key', (req, res) => {
  try {
    const { key } = req.params;
    const config = readConfig();
    if (!config.promptCategories || !Object.prototype.hasOwnProperty.call(config.promptCategories, key)) {
      return res.status(404).json({ error: 'Category not found' });
    }

    delete config.promptCategories[key];
    writeConfig(config);
    res.json({ message: 'Category deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update config' });
  }
});

// Catch-all handler: for any unhandled request, serve the SPA entry point.
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});