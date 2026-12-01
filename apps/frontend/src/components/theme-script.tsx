/** Inline before paint — avoids light flash when stored theme is dark. */
export function ThemeScript(): React.JSX.Element {
  const code = `(function(){try{var t=localStorage.getItem("tt-theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
