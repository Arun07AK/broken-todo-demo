const express = require("express");
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// FLAW: Hardcoded API key
const OPENAI_API_KEY = "sk-proj-123456789abcdef";
const DB_PASSWORD = "admin123";

let todos = [];
let users = [];

// Serve HTML with interactive UI
app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head><title>QuickTodo - Vibe Coded</title></head>
<body style="font-family:system-ui; max-width:600px; margin:40px auto; background:#111; color:#eee; padding:20px;">
  <h1 style="color:#3b82f6;">QuickTodo</h1>
  <p style="color:#888;">Built with Cursor in 5 minutes</p>

  <div style="margin:20px 0;">
    <input type="text" id="todoInput" placeholder="Add a task..."
      style="padding:10px; width:350px; background:#222; color:#fff; border:1px solid #333; border-radius:6px;">
    <button onclick="addTodo()"
      style="padding:10px 20px; background:#3b82f6; color:#fff; border:none; border-radius:6px; cursor:pointer; margin-left:4px;">
      Add
    </button>
  </div>

  <div id="todoList"></div>

  <h3 style="margin-top:30px; color:#888;">Search</h3>
  <input type="text" id="searchBox" placeholder="Search..."
    oninput="search(this.value)"
    style="padding:10px; width:300px; background:#222; color:#fff; border:1px solid #333; border-radius:6px;">
  <div id="searchResults"></div>

  <script>
    async function addTodo() {
      const input = document.getElementById('todoInput');
      const text = input.value;
      if (!text) return;

      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ text })
      });
      const data = await res.json();

      // FLAW: innerHTML without escaping — XSS
      const div = document.createElement('div');
      div.innerHTML = '<div style="padding:10px; background:#1a1a2e; border-radius:6px; margin:6px 0; border-left:3px solid #3b82f6;">' + data.todo.text + '</div>';
      document.getElementById('todoList').appendChild(div);
      input.value = '';
    }

    async function search(q) {
      if (!q) { document.getElementById('searchResults').innerHTML = ''; return; }
      const res = await fetch('/api/search?q=' + q);
      const html = await res.text();
      // FLAW: renders unsanitized HTML
      document.getElementById('searchResults').innerHTML = html;
    }
  </script>
</body>
</html>`);
});

// Create todo
app.post("/api/todos", (req, res) => {
  try {
    const { text } = req.body;
    const todo = { id: todos.length + 1, text, done: false };
    todos.push(todo);
    res.json({ todo });
  } catch(e) {} // FLAW: empty catch
});

// Search — FLAW: reflects user input without sanitization
app.get("/api/search", (req, res) => {
  const q = req.query.q || "";
  const results = todos.filter(t => t.text.includes(q));
  res.send("<h4 style='color:#888'>Results for: " + q + "</h4>" +
    results.map(t => "<div style='padding:6px; color:#ddd;'>" + t.text + "</div>").join(""));
});

// FLAW: password logging
app.post("/signup", (req, res) => {
  const { email, password } = req.body;
  console.log("User password:", password);
  users.push({ email, password });
  res.send("User created");
});

// FLAW: dangerous eval
app.post("/run", (req, res) => {
  const code = req.body.code;
  eval(code);
  res.send("Executed");
});

// FLAW: empty catch
app.get("/data", async (req, res) => {
  try { throw new Error("Something broke"); } catch (err) {}
  res.send("ok");
});

app.get("/api/todos", (req, res) => res.json(todos));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("QuickTodo running on port " + PORT));
