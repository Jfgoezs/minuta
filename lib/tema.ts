export const CLAVE_TEMA = 'minuta-tema';

/** Se ejecuta antes de pintar la página, para que no aparezca un instante con el otro tema. */
export const PREPARAR_TEMA = `(() => {
  let tema;
  try { tema = localStorage.getItem('${CLAVE_TEMA}'); } catch {}
  if (tema !== 'claro' && tema !== 'oscuro') tema = matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
  document.documentElement.dataset.tema = tema;
})()`;
