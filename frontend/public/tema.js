// Se carga en el head, antes de dibujar, para que no haya un destello blanco al abrir en modo oscuro.
// Es un archivo aparte porque la CSP no permite scripts en linea. La clave y los colores
// de la barra del celular son los mismos de src/lib/tema.ts.
;(function () {
  var oscuro = localStorage.getItem('tema') === 'oscuro'
  document.documentElement.classList.toggle('dark', oscuro)
  var barra = document.querySelector('meta[name="theme-color"]')
  if (barra) barra.content = oscuro ? '#11171b' : '#ffffff'
})()
