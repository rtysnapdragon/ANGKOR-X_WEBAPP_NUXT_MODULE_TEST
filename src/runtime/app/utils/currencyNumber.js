export default (number) => {
  number = parseFloat(number);
  let str = number.toString();
  if (str.includes('.')) {
    let decimalLength = str.split('.')[1].length;
    if (decimalLength <= 2) {
      return number.toFixed(2);
    } else {
      // number.toFixed(Math.min(decimalLength, 4));
      return number.toFixed(Math.min(decimalLength, 2));
    }
  } else {
    return number.toFixed(2);
  }
};
