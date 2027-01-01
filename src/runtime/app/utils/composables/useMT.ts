export const useMT = () => {
  return useState('mt', () => ({
    isLayoutMT: false, // default safe value
    // you can add other default properties here
  }))
}