import { useForm, useStore } from '@tanstack/react-form'
import type { CreateGoalInput, GoalDto, HabitSummaryDto } from '@habit-shaper/shared'
import { goalFormSchema, type GoalFormValues } from '../../lib/form-schemas.ts'
import { fieldError } from '../../lib/form.ts'
import { Button } from '../atoms/Button.tsx'
import { Input, Select } from '../atoms/Input.tsx'
import { FormField } from '../molecules/FormField.tsx'

export function GoalForm({
  goal,
  habits,
  serverErrors,
  onSubmit,
  onCancel,
}: {
  goal?: GoalDto
  habits: HabitSummaryDto[]
  serverErrors?: Record<string, string[]>
  onSubmit: (values: CreateGoalInput) => Promise<unknown>
  onCancel: () => void
}) {
  const defaultValues: GoalFormValues = {
    title: goal?.title ?? '',
    habitId: String(goal?.habit.id ?? habits[0]?.id ?? ''),
    targetDays: String(goal?.targetDays ?? 30),
    deadline: goal?.deadline ?? '',
  }
  const form = useForm({
    defaultValues,
    validators: { onChange: goalFormSchema, onSubmit: goalFormSchema },
    onSubmit: async ({ value }) => {
      await onSubmit(goalFormSchema.parse(value))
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
      <form.Field name="title">
        {(field) => (
          <FormField
            label="Title"
            error={fieldError(field, { submitted, serverErrors, name: 'title' })}
          >
            {(control) => (
              <Input
                {...control}
                autoFocus
                maxLength={150}
                placeholder="e.g. 30-day reading streak"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FormField>
        )}
      </form.Field>

      <form.Field name="habitId">
        {(field) => (
          <FormField
            label="Linked habit"
            hint="Progress follows this habit's current streak."
            error={fieldError(field, { submitted, serverErrors, name: 'habitId' })}
          >
            {(control) => (
              <Select
                {...control}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              >
                {habits.map((habit) => (
                  <option key={habit.id} value={habit.id}>
                    {habit.name} ({habit.type})
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}
      </form.Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <form.Field name="targetDays">
          {(field) => (
            <FormField
              label="Target streak (days)"
              error={fieldError(field, { submitted, serverErrors, name: 'targetDays' })}
            >
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={3650}
                  className="font-mono"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              )}
            </FormField>
          )}
        </form.Field>

        <form.Field name="deadline">
          {(field) => (
            <FormField
              label="Deadline (optional)"
              error={fieldError(field, { submitted, serverErrors, name: 'deadline' })}
            >
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  className="font-mono"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              )}
            </FormField>
          )}
        </form.Field>
      </div>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <div className="flex flex-wrap justify-end gap-3">
            <Button onClick={onCancel}>Cancel</Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {goal ? 'Save changes' : 'Save goal'}
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  )
}
