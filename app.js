require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
// express-session: after login the user is stored server-side in req.session; the browser only keeps a session-id cookie.
// httpOnly = JavaScript in the page cannot read the cookie (protects against XSS cookie theft).
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 2 * 60 * 60 * 1000 },
}));
// Makes 'user' and a one-time 'flash' message available in every EJS view.
// Flash = message saved in the session, shown once after a redirect, then deleted.
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

app.get('/', (req, res) => res.redirect(req.session.user ? '/projects' : '/login'));
app.use(require('./src/routes/authRoutes'));
app.use(require('./src/routes/projectRoutes'));
app.use(require('./src/routes/taskRoutes'));
app.use(notFound);
app.use(errorHandler);

app.listen(process.env.PORT || 3000, () => console.log('Running on http://localhost:' + (process.env.PORT || 3000)));
