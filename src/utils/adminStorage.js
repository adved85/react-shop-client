const KEY = "adminStorage";

export const getAdminStorage = () => JSON.parse(localStorage.getItem(KEY));
export const setAdminStorage = (admin) => localStorage.setItem(KEY, JSON.stringify(admin));
export const removeAdminStorage = () => localStorage.removeItem(KEY);
