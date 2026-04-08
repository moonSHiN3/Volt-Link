import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useRole } from "@/providers/RoleProvider";
import { SignIn, EnvelopeSimple, Lock, Eye, EyeSlash } from "@phosphor-icons/react";

export default function Login() {
  const { loginWithCredentials, isLoading } = useRole();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter both email and password");
      return;
    }

    const result = await loginWithCredentials(email, password);
    if (!result.success) {
      setError(result.error || "Invalid credentials");
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="w-full max-w-sm mx-4">
        <div className="flex flex-col items-center mb-8">
          <img src="/favicon.png" alt="VoltLink" className="h-10 mb-4" data-testid="img-login-logo" />
          <h1 className="text-2xl font-bold font-heading tracking-tight" data-testid="text-login-title">
            Welcome to VoltLink
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 font-heading" data-testid="text-login-subtitle">
            Grid-Aware EV Charging Intelligence
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium font-heading">
              Email
            </label>
            <div className="relative">
              <EnvelopeSimple weight="duotone" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="pl-9"
                data-testid="input-email"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium font-heading">
              Password
            </label>
            <div className="relative">
              <Lock weight="duotone" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pl-9 pr-10"
                data-testid="input-password"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2" data-testid="text-login-error">
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
            data-testid="button-login"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                Signing in...
              </span>
            ) : (
              <>
                <SignIn weight="duotone" className="w-4 h-4 mr-2" />
                Sign In
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
