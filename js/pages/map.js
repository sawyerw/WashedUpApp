// Map page – your finds + community finds as pins (built in step 5 with Leaflet)

export const title = 'Map';

export function render(main) {
  main.innerHTML = `
    <h1>Find Map</h1>
    <div class="page-placeholder">
      <p>A map of your finds and finds from the Washed Up community will appear here.</p>
    </div>
  `;
}
