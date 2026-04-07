import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export type Role = "FLEET_MANAGER" | "DISCOM_MANAGER" | "CPO";

const VALID_ROLES: Role[] = ["FLEET_MANAGER", "DISCOM_MANAGER", "CPO"];

const BACKEND_ROLE_TO_FRONTEND: Record<string, Role> = {
    FLEET_MGR: "FLEET_MANAGER",
    CPO_MGR: "CPO",
    DISCOM_MGR: "DISCOM_MANAGER",
};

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
    loginWithCredentials: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
}

const SESSION_KEY = "voltlink-session";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

function getSession(): { user: RoleUser; role: Role; expiry: number } | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const session = JSON.parse(raw);
        if (Date.now() > session.expiry) {
            localStorage.removeItem(SESSION_KEY);
            return null;
        }
        return session;
    } catch {
        localStorage.removeItem(SESSION_KEY);
        return null;
    }
}

function saveSession(user: RoleUser, role: Role) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
        user,
        role,
        expiry: Date.now() + SESSION_DURATION_MS,
    }));
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
    const session = getSession();
    const [role, setRoleState] = useState<Role>(session?.role || "FLEET_MANAGER");
    const [user, setUser] = useState<RoleUser | null>(session?.user || null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(!!session);

    const fetchUserForRole = useCallback(async (targetRole: Role) => {
        setIsLoading(true);
        try {
            const backendRole = ROLE_TO_BACKEND_ROLE[targetRole];
            const response = await fetch(`/api/v1/users?role=${backendRole}&page=1&page_size=1`);
            if (response.ok) {
                const data = await response.json();
                if (data.data && data.data.length > 0) {
                    setUser(data.data[0]);
                    // Update session with new user/role
                    saveSession(data.data[0], targetRole);
                } else {
                    setUser(null);
                }
            }
        } catch (error) {
            console.error("Failed to fetch user for role:", error);
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const setRole = useCallback((newRole: Role) => {
        setRoleState(newRole);
        fetchUserForRole(newRole);
    }, [fetchUserForRole]);

    const loginWithCredentials = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
        setIsLoading(true);
        try {
            const response = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                const data = await response.json();
                return { success: false, error: data.error || "Invalid credentials" };
            }

            const userData: RoleUser = await response.json();
            const frontendRole = BACKEND_ROLE_TO_FRONTEND[userData.role];

            if (!frontendRole) {
                return { success: false, error: "This account is not authorized for the web portal" };
            }

            setUser(userData);
            setRoleState(frontendRole);
            setIsAuthenticated(true);
            saveSession(userData, frontendRole);

            return { success: true };
        } catch (error) {
            return { success: false, error: "Network error. Please try again." };
        } finally {
            setIsLoading(false);
        }
    }, []);

    const logout = useCallback(() => {
        setIsAuthenticated(false);
        setUser(null);
        setRoleState("FLEET_MANAGER");
        localStorage.removeItem(SESSION_KEY);
    }, []);

    return (
        <RoleContext.Provider value={{ role, user, isLoading, isAuthenticated, setRole, loginWithCredentials, logout }}>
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
