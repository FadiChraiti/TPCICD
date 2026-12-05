function greet(name) {
  if (typeof name !== 'string' || name.trim() === '') {
    return 'Hello Render!'
  }
  return `Hello ${name.trim()}!`
}

module.exports = { greet }
