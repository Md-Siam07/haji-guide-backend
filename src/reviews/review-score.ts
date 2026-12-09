/** Overall score = mean of the ratings given (refund is optional), rounded to one decimal. */
export function computeOverall(r: {
  ratingTicket: number; ratingHotel: number; ratingFood: number; ratingGuide: number; ratingBehavior: number; ratingRefund?: number | null;
}): number {
  const values = [r.ratingTicket, r.ratingHotel, r.ratingFood, r.ratingGuide, r.ratingBehavior];
  if (r.ratingRefund != null) values.push(r.ratingRefund);
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}
