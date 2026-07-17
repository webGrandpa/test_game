// ⏳ Promise + timeout — ცუდ ინტერნეტზე ეკრანი უსასრულოდ რომ არ დაეკიდოს.
// timeout-ზე უარყოფს Error(errorCode)-ით; თავად promise ფონზე აგრძელებს —
// გამომძახებელმა საჭიროებისას თვითონ გაწმინდოს მისი გვიანი შედეგი.
export const raceWithTimeout = (promise, timeoutMs, errorCode = 'TIMEOUT') => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(errorCode)), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
};
