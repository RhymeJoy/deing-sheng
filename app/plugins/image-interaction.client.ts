function preventImageInteraction(event: Event) {
  const target = event.target

  if (target instanceof Element && target.closest('img')) {
    event.preventDefault()
  }
}

export default defineNuxtPlugin(() => {
  const style = document.createElement('style')
  style.textContent = `
    img {
      -webkit-user-drag: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }
  `
  document.head.append(style)

  document.addEventListener('contextmenu', preventImageInteraction, true)
  document.addEventListener('dragstart', preventImageInteraction, true)
})
