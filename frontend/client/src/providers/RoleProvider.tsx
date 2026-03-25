import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export type Role = "FLEET_MANAGER" | "DISCOM_MANAGER" | "CPO";

const VALID_ROLES: Role[] = ["FLEET_MANAGER", "DISCOM_MANAGER", "CPO"];

const ROLE_TO_BACKEND_ROLE: Record<Role, string> = {
    FLEET_MANAGER: "FLEET_MGR",
    DISCOM_MANAGER: "DISCOM_MGR",
    CPO: "CPO_MGR",
};

export interface RoleUser {
    id: number;
    name: string;
    email: string;
    role: string;
    is_active: boolean;
}

interface RoleContextType {
    role: Role;
    user: RoleUser | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    setRole: (role: Role) => void;
    login: () => void;
    logout: () => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
    const [role, setRoleState] = useState<Role>("FLEET_MANAGER");
    const [user, setUser] = useState<RoleUser | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("voltlink-auth") === "true");

    const fetchUserForRole = useCallback(async (targetRole: Role) => {
        setIsLoading(true);
        try {
            const backendRole = ROLE_TO_BACKEND_ROLE[targetRole];
            const response = await fetch(`/api/v1/users?role=${backendRole}&page=1&page_size=1`);
            if (response.ok) {
                const data = await response.json();
                if (data.data && data.data.length > 0) {
                    setUser(data.data[0]);
                    localStorage.setItem("voltlink-user", JSON.stringify(data.data[0]));
                } else {
                    setUser(null);
                    localStorage.removeItem("voltlink-user");
                }
            }
        } catch (error) {
            console.error("Failed to fetch user for role:", error);
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const savedRole = localStorage.getItem("voltlink-role") as Role;
        const savedUser = localStorage.getItem("voltlink-user");
        
        if (savedRole && VALID_ROLES.includes(savedRole)) {
            setRoleState(savedRole);
        }

        if (!isAuthenticated) return;

        if (savedRole && VALID_ROLES.includes(savedRole)) {
            if (savedUser) {
                try {
                    setUser(JSON.parse(savedUser));
                } catch {
                    fetchUserForRole(savedRole);
                }
            } else {
                fetchUserForRole(savedRole);
            }
        } else {
            fetchUserForRole("FLEET_MANAGER");
        }
    }, [fetchUserForRole, isAuthenticated]);

    const setRole = useCallback((newRole: Role) => {
        setRoleState(newRole);
        localStorage.setItem("voltlink-role", newRole);
        fetchUserForRole(newRole);
    }, [fetchUserForRole]);

    const login = useCallback(() => {
        setIsAuthenticated(true);
        localStorage.setItem("voltlink-auth", "true");
    }, []);

    const logout = useCallback(() => {
        setIsAuthenticated(false);
        setUser(null);
        localStorage.removeItem("voltlink-auth");
        localStorage.removeItem("voltlink-user");
    }, []);

    return (
        <RoleContext.Provider value={{ role, user, isLoading, isAuthenticated, setRole, login, logout }}>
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
