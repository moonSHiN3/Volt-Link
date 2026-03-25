import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRole, type Role } from "@/providers/RoleProvider";
import { SignIn, EnvelopeSimple } from "@phosphor-icons/react";

const ROLES: { value: Role; label: string; description: string }[] = [
  { value: "FLEET_MANAGER", label: "Fleet Manager", description: "Manage EV fleets, vehicles, and charging" },
  { value: "DISCOM_MANAGER", label: "DISCOM Manager", description: "Grid operations, power and demand" },
  { value: "CPO", label: "CPO Manager", description: "Charging stations, pricing and revenue" },
];

export default function Login() {
  const { setRole, login } = useRole();
  const [email, setEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<Role>("FLEET_MANAGER");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setRole(selectedRole);
    login();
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

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium font-heading">
              Email
            </label>
            <div className="relative">
              <EnvelopeSimple weight="duotone" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="you@voltlink.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
                required
                data-testid="input-email"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium font-heading">
              Select Role
            </label>
            <RadioGroup
              value={selectedRole}
              onValueChange={(v) => setSelectedRole(v as Role)}
              className="gap-3"
              data-testid="radiogroup-role"
            >
              {ROLES.map((r) => (
                <label
                  key={r.value}
                  htmlFor={`role-${r.value}`}
                  className={`flex items-center gap-3 rounded-md border px-4 py-3 cursor-pointer transition-colors ${
                    selectedRole === r.value
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                  data-testid={`option-role-${r.value}`}
                >
                  <RadioGroupItem value={r.value} id={`role-${r.value}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium font-heading">{r.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{r.description}</p>
                  </div>
                </label>
              ))}
            </RadioGroup>
          </div>

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-eco-green-500 to-eco-blue-500 text-neutral-teal-950 font-semibold hover:opacity-90 transition-opacity"
            disabled={!email.trim()}
            data-testid="button-login"
          >
            <SignIn weight="duotone" className="w-4 h-4 mr-2" />
            Sign In
          </Button>
        </form>
      </div>
    </div>
  );
}
