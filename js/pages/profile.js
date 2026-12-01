// Profile / Settings page – name, stats, AI key, about (built in step 6)

export const title = 'Profile';

export function render(main) {
  main.innerHTML = `
    <h1>Profile &amp; Settings</h1>
    <div class="page-placeholder">
      <p>Your name, beach stats, AI identification settings, and app info will appear here.</p>
    </div>
  `;
}
