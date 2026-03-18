import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { CheckCircle, WarningCircle, XCircle, Info } from "@phosphor-icons/react"

function ToastIcon({ variant }: { variant?: string }) {
  switch (variant) {
    case "success":
      return <CheckCircle className="w-5 h-5 text-eco-green-500 flex-shrink-0" weight="duotone" />
    case "warning":
      return <WarningCircle className="w-5 h-5 text-amber-500 flex-shrink-0" weight="duotone" />
    case "destructive":
      return <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" weight="duotone" />
    default:
      return <Info className="w-5 h-5 text-eco-blue-500 flex-shrink-0" weight="duotone" />
  }
}

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider duration={3500}>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="flex gap-3 w-full">
              <ToastIcon variant={props.variant ?? undefined} />
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
            </div>
            {action}
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
