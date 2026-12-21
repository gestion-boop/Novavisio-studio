/** A Studio-only footer silhouette. It does not use or alter the visit palette. */
export function StudioDockWave(){
  return <svg className="nv-studio-dock-wave" viewBox="0 0 1000 64" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 48H40C92 48 100 8 151 8H849C900 8 908 48 960 48H1000V64H0Z" fill="var(--nv-editor-surface,#fff)"/>
    <path d="M0 48H40C92 48 100 8 151 8H849C900 8 908 48 960 48H1000" fill="none" stroke="var(--nv-editor-line,#cadbe0)" vectorEffect="non-scaling-stroke"/>
  </svg>;
}
