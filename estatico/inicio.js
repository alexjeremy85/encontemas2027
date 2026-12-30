// Liga a versão animada só para quem não pediu menos movimento
if (!matchMedia('(prefers-reduced-motion:reduce)').matches && window.WebGL2RenderingContext) document.documentElement.classList.add('vivo')
