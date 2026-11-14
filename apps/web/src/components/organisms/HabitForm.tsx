import { useForm, useStore } from '@tanstack/react-form'
import {
  type CreateHabitInput,
  type HabitSummaryDto,
  type HabitType,
  type IsoDate,
} from '@habit-shaper/shared'
import { habitFormSchema, type HabitFormValues } from '../../lib/form-schemas.ts'
import { fieldError } from '../../lib/form.ts'
import { Button } from '../atoms/Button.tsx'
import { Input, Textarea } from '../atoms/Input.tsx'
import { FormField } from '../molecules/FormField.tsx'
import { SegmentedControl } from '../molecules/SegmentedControl.tsx'

const TYPE_OPTIONS = [
  { value: 'build' as const, label: 'Build a habit', thumbClass: 'bg-primary' },
  { value: 'break' as const, label: 'Break a habit', thumbClass: 'bg-secondary' },
]

const START_HINT: Record<HabitType, string> = {
  build: 'The first day you plan to do it.',
  break: 'Your first clean day. It counts as day 1.',
}

/**
 * Create or edit a habit. Validated with the same zod schema as the API.
 * In edit mode the type is locked: it changes what every logged day means.
 */
export function HabitForm({
  habit,
  defaultType = 'build',
  today,
  serverErrors,
  onSubmit,
  onCancel,
  onTypeChange,
}: {
  habit?: HabitSummaryDto
  defaultType?: HabitType
  today: IsoDate
  serverErrors?: Record<string, string[]>
  onSubmit: (values: CreateHabitInput) => Promise<unknown>
  onCancel: () => void
  /** Lets the surrounding modal recolour its accent while the user switches type. */
  onTypeChange?: (type: HabitType) => void
}) {
  const isEdit = habit !== undefined
  const defaultValues: HabitFormValues = {
    type: habit?.type ?? defaultType,
    name: habit?.name ?? '',
    description: habit?.description ?? '',
    startDate: habit?.startDate ?? today,
  }
  const form = useForm({
    defaultValues,
    validators: { onChange: habitFormSchema, onSubmit: habitFormSchema },
    onSubmit: async ({ value }) => {
      const parsed = habitFormSchema.parse(value)
      await onSubmit({
        ...parsed,
        description: parsed.description === '' ? null : parsed.description,
      })
    },
  })
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0)

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.Field name="type">
        {(field) => (
          <FormField
            label="I want to..."
            hint={isEdit ? 'The type cannot change after creation.' : undefined}
          >
            {(control) => (
              <SegmentedControl
                id={control.id}
                aria-describedby={control['aria-describedby']}
                options={TYPE_OPTIONS}
                value={field.state.value}
                onChange={(value) => {
                  field.handleChange(value)
                  onTypeChange?.(value)
                }}
                disabled={isEdit}
              />
            )}
          </FormField>
        )}
      </form.Field>

      <form.Field name="name">
        {(field) => (
          <FormField
            label="Name"
            error={fieldError(field, { submitted, serverErrors, name: 'name' })}
          >
            {(control) => (
              <Input
                {...control}
                autoFocus
                maxLength={100}
                placeholder="e.g. Meditate 10 minutes"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FormField>
        )}
      </form.Field>

      <form.Field name="description">
        {(field) => (
          <FormField
            label="Description (optional)"
            error={fieldError(field, { submitted, serverErrors, name: 'description' })}
          >
            {(control) => (
              <Textarea
                {...control}
                maxLength={500}
                placeholder="Why it matters to you"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FormField>
        )}
      </form.Field>

      <form.Subscribe selector={(state) => state.values.type}>
        {(type) => (
          <form.Field name="startDate">
            {(field) => (
              <FormField
                label="Start date"
                hint={START_HINT[type]}
                error={fieldError(field, { submitted, serverErrors, name: 'startDate' })}
              >
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    max={today}
                    className="font-mono"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                  />
                )}
              </FormField>
            )}
          </form.Field>
        )}
      </form.Subscribe>

      <form.Subscribe selector={(state) => [state.isSubmitting, state.values.type] as const}>
        {([isSubmitting, type]) => (
          <div className="flex flex-wrap justify-end gap-3">
            <Button onClick={onCancel}>Cancel</Button>
            <Button
              type="submit"
              variant={type === 'build' ? 'primary' : 'secondary'}
              loading={isSubmitting}
            >
              {isEdit ? 'Save changes' : 'Save habit'}
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  )
}
