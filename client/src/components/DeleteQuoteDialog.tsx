import { Trash2Icon } from 'lucide-react'
import { IconAction } from '@/components/IconAction'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

// Shared by the list and the detail page so deleting behaves the same in both.
export function DeleteQuoteDialog({
  customerName,
  onConfirm,
}: {
  customerName: string
  onConfirm: () => void
}) {
  return (
    <AlertDialog>
      <IconAction label="Delete quote">
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete quote"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2Icon className="size-4" aria-hidden="true" />
          </Button>
        </AlertDialogTrigger>
      </IconAction>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this quote?</AlertDialogTitle>
          <AlertDialogDescription>
            The quote for {customerName} will be removed permanently. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Keep quote</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            Delete quote
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
