import React, { createContext, useContext, useState, useEffect } from "react";

export type Role = "FLEET_MANAGER" | "DISCOM_MANAGER";

interface RoleContextType {
    role: Role;
    setRole: (role: Role) => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
    const [role, setRoleState] = useState<Role>("FLEET_MANAGER");

    useEffect(() => {
        const savedRole = localStorage.getItem("voltlink-role") as Role;
        if (savedRole && (savedRole === "FLEET_MANAGER" || savedRole === "DISCOM_MANAGER")) {
            setRoleState(savedRole);
        }
    }, []);

    const setRole = (newRole: Role) => {
        setRoleState(newRole);
        localStorage.setItem("voltlink-role", newRole);
    };

    return (
        <RoleContext.Provider value={{ role, setRole }}>
            {children}
        </RoleContext.Provider>
    );
}

export function useRole() {
    const context = useContext(RoleContext);
    if (context === undefined) {
        throw new Error("useRole must be used within a RoleProvider");
    }
    return context;
}
