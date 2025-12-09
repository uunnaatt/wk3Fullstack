const API_URL = 'http://localhost:3000/movies';

const movieListDiv = document.getElementById('movie-list');
const searchInput = document.getElementById('search-input');
const form = document.getElementById('add-movie-form');
const messageDiv = document.getElementById('message');

let allMovies = [];

function setMessage(text, isError = false) {
  messageDiv.textContent = text || '';
  messageDiv.style.color = isError ? 'crimson' : 'green';
  if (text) setTimeout(() => { messageDiv.textContent = ''; }, 3000);
}

// render movies (uses data-id attributes for buttons)
function renderMovies(moviesToDisplay) {
  movieListDiv.innerHTML = '';
  if (!moviesToDisplay || moviesToDisplay.length === 0) {
    movieListDiv.innerHTML = '<p>No movies found matching your criteria.</p>';
    return;
  }

  moviesToDisplay.forEach(movie => {
    const el = document.createElement('div');
    el.className = 'movie-item';
    el.innerHTML = `
      <div class="movie-info">
        <p><strong>${escapeHtml(movie.title)}</strong> (${movie.year}) - ${escapeHtml(movie.genre)}</p>
      </div>
      <div class="movie-actions">
        <button class="edit-btn" data-id="${movie.id}">Edit</button>
        <button class="delete-btn" data-id="${movie.id}">Delete</button>
      </div>
    `;
    movieListDiv.appendChild(el);
  });
}

// basic escaping to avoid breaking HTML when rendering user input
function escapeHtml(unsafe) {
  return String(unsafe || '').replace(/[&<>"']/g, function(m) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];
  });
}

// READ
function fetchMovies() {
  fetch(API_URL)
    .then(res => {
      if (!res.ok) throw new Error('Network response was not ok');
      return res.json();
    })
    .then(movies => {
      allMovies = movies;
      renderMovies(allMovies);
    })
    .catch(err => {
      console.error('Error fetching movies:', err);
      setMessage('Could not fetch movies. Is JSON Server running?', true);
    });
}

fetchMovies();

// SEARCH (client-side)
searchInput.addEventListener('input', () => {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) return renderMovies(allMovies);
  const filtered = allMovies.filter(m => 
    (m.title || '').toString().toLowerCase().includes(term) ||
    (m.genre || '').toString().toLowerCase().includes(term)
  );
  renderMovies(filtered);
});

// CREATE
form.addEventListener('submit', function(e) {
  e.preventDefault();
  const newMovie = {
    title: document.getElementById('title').value.trim(),
    genre: document.getElementById('genre').value.trim(),
    year: parseInt(document.getElementById('year').value, 10)
  };
  if (!newMovie.title || !newMovie.year) {
    setMessage('Please provide title and year.', true);
    return;
  }

  fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newMovie)
  })
  .then(res => {
    if (!res.ok) throw new Error('Failed to add movie');
    return res.json();
  })
  .then(() => {
    form.reset();
    setMessage('Movie added.');
    fetchMovies();
  })
  .catch(err => {
    console.error('Error adding movie:', err);
    setMessage('Failed to add movie.', true);
  });
});

// EVENT DELEGATION for Edit/Delete (safer than inline onclick)
movieListDiv.addEventListener('click', (e) => {
  const editBtn = e.target.closest('.edit-btn');
  const delBtn = e.target.closest('.delete-btn');

  if (editBtn) {
    const id = editBtn.dataset.id;
    handleEdit(parseInt(id, 10));
  } else if (delBtn) {
    const id = delBtn.dataset.id;
    handleDelete(parseInt(id, 10));
  }
});

// handle edit: open prompts and PUT
function handleEdit(movieId) {
  const movie = allMovies.find(m => m.id === movieId);
  if (!movie) { setMessage('Movie not found', true); return; }

  const newTitle = prompt('Enter new Title:', movie.title);
  if (newTitle === null) return; // cancelled
  const newYearStr = prompt('Enter new Year:', movie.year);
  if (newYearStr === null) return;
  const newGenre = prompt('Enter new Genre:', movie.genre);
  if (newGenre === null) return;

  const updated = {
    id: movieId,
    title: newTitle.trim(),
    year: parseInt(newYearStr, 10),
    genre: newGenre.trim()
  };

  if (!updated.title || Number.isNaN(updated.year)) {
    setMessage('Invalid title or year.', true);
    return;
  }

  fetch(`${API_URL}/${movieId}`, {
    method: 'PUT', // or PATCH if you prefer partial updates
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updated)
  })
  .then(res => {
    if (!res.ok) throw new Error('Failed to update movie');
    return res.json();
  })
  .then(() => {
    setMessage('Movie updated.');
    fetchMovies();
  })
  .catch(err => {
    console.error('Error updating movie:', err);
    setMessage('Failed to update movie.', true);
  });
}

// handle delete
function handleDelete(movieId) {
  if (!confirm('Are you sure you want to delete this movie?')) return;
  fetch(`${API_URL}/${movieId}`, { method: 'DELETE' })
    .then(res => {
      if (!res.ok) throw new Error('Failed to delete movie');
      setMessage('Movie deleted.');
      fetchMovies();
    })
    .catch(err => {
      console.error('Error deleting movie:', err);
      setMessage('Failed to delete movie.', true);
    });
}
