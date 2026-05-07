import { createContext, useState, useContext } from 'react';

const BudgetContext = createContext();

export const BudgetProvider = ({ children }) => {
  return (
    <BudgetContext.Provider value={{ }}>
      {children}
    </BudgetContext.Provider>
  );
};

export const useBudget = () => useContext(BudgetContext);
