import express from "express";
import cors from "cors";

const app = express();
const PORT = 5000;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// fake DB (in memory)
let tasks = [];

/* =======================
   GET all tasks
======================= */
app.get("/api/tasks", (req, res) => {
  res.json(tasks);
});

/* =======================
   ADD task
======================= */
app.post("/api/tasks", (req, res) => {
  const { title } = req.body;

  const newTask = {
    id: Date.now(),
    title
  };

  tasks.push(newTask);

  res.json(newTask);
});

/* =======================
   DELETE task
======================= */
app.delete("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);

  tasks = tasks.filter((t) => t.id !== id);

  res.json({ message: "Task deleted" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});