// Find Detail page – one find: photo, info, edit, delete, mark cleaned, share (built in step 4)
// URL: #/find/:id  → params[0] is the find's id

export const title = 'Find Details';

export function render(main, params) {
  const id = params[0] || '(none)';

  main.innerHTML = `
    <h1>Find Details</h1>
    <div class="page-placeholder">
      <p>Details for find <strong id="find-id"></strong> will appear here.</p>
      <p><a href="#/journal">Back to Journal</a></p>
    </div>
  `;

  // textContent (not innerHTML) so text from the URL can never inject HTML
  main.querySelector('#find-id').textContent = id;
}
