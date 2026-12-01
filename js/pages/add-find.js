// Add Find page – camera/upload → AI identify → describe → save (built in step 4)

export const title = 'Add Find';

export function render(main) {
  main.innerHTML = `
    <h1>Add a Find</h1>
    <div class="page-placeholder">
      <p>Take or upload a photo, let AI identify it, add a description and location, then save it to your journal.</p>
    </div>
  `;
}
