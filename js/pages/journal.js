// Journal page – list of the user's saved finds (built in step 4)

export const title = 'Journal';

export function render(main) {
  main.innerHTML = `
    <h1>My Beach Journal</h1>
    <div class="page-placeholder">
      <p>Your saved finds will appear here, with filters for litter, plants, animals, and objects.</p>
      <p><a href="#/find/demo">Open a sample find (tests the Find Detail page)</a></p>
    </div>
  `;
}
