import { useState } from "react";
import { AdminContext } from "./AdminContext";
import { logout as logoutAdminApi } from "../../api/adminAuth";
import { getAdminStorage, removeAdminStorage } from "../../utils/adminStorage";

// Provider only — the context object and the useAdmin hook live in
// AdminContext.js, see the note there.
export const AdminContextProvider = ({children}) => {
    const [admin, setAdmin] = useState(getAdminStorage);

    const login = (admin) => {
        setAdmin(admin)
    }
    const logout = async () => {
        try {
            await logoutAdminApi();
        } catch {
            // client.js safely logs the error using `describeError` function and displays a toast notification
        } finally {
            // Log out locally even if the server call failed — the user asked to leave.
            removeAdminStorage();
            setAdmin(null);
        }
    }

    return <AdminContext.Provider value={{admin, login, logout}}>
        {children}
    </AdminContext.Provider>
};
