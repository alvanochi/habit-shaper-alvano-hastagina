import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { endAnimation } from '../../test/render.tsx'
import { describe, expect, it, vi } from 'vitest'
import { Input } from '../atoms/Input.tsx'
import { FormField } from './FormField.tsx'
import { ProgressBar } from './ProgressBar.tsx'
import { SegmentedControl } from './SegmentedControl.tsx'
import { StreakCounter } from './StreakCounter.tsx'
import { WeekStrip, dayStatus } from './WeekStrip.tsx'

describe('FormField', () => {
  it('links the label and error message to the control', () => {
    render(
      <FormField label="Email" error="Enter a valid email address.">
        {(control) => <Input {...control} />}
      </FormField>,
    )
    const input = screen.getByLabelText('Email')
    const message = screen.getByRole('alert')
    expect(message.textContent).toBe('Enter a valid email address.')
    expect(input.getAttribute('aria-describedby')).toBe(message.id)
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('shows a hint when there is no error', () => {
    render(
      <FormField label="Start date" hint="The first day you plan to do it.">
        {(control) => <Input {...control} />}
      </FormField>,
    )
    expect(screen.getByLabelText('Start date').getAttribute('aria-invalid')).toBeNull()
    expect(screen.getByText('The first day you plan to do it.')).toBeTruthy()
  })
})

describe('StreakCounter', () => {
  it('shows the new value and keeps the old one only for the roll-out animation', () => {
    const { rerender, container } = render(<StreakCounter value={4} />)
    expect(screen.getByTestId('streak-value').textContent).toBe('4')

    rerender(<StreakCounter value={5} />)
    expect(screen.getByTestId('streak-value').textContent).toBe('5')
    const outgoing = container.querySelector('[aria-hidden="true"]')
    expect(outgoing?.textContent).toBe('4')

    endAnimation(outgoing as Element)
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull()
  })
})

describe('WeekStrip', () => {
  const base = { startDate: '2026-11-10', today: '2026-11-13' }

  it('classifies build days', () => {
    const logged = new Set(['2026-11-11', '2026-11-13'])
    const status = (date: string) => dayStatus(date, { ...base, logged, type: 'build' })
    expect(status('2026-11-09')).toBe('inactive') // before start
    expect(status('2026-11-10')).toBe('missed')
    expect(status('2026-11-11')).toBe('done')
    expect(status('2026-11-13')).toBe('done')
    expect(status('2026-11-14')).toBe('inactive') // future
    expect(dayStatus('2026-11-13', { ...base, logged: new Set(), type: 'build' })).toBe('pending')
  })

  it('classifies break days as clean or relapse', () => {
    const logged = new Set(['2026-11-12'])
    expect(dayStatus('2026-11-11', { ...base, logged, type: 'break' })).toBe('clean')
    expect(dayStatus('2026-11-12', { ...base, logged, type: 'break' })).toBe('relapse')
  })

  it('renders seven labelled cells', () => {
    render(
      <WeekStrip
        weekStart="2026-11-09"
        loggedDates={['2026-11-11']}
        startDate="2026-11-10"
        today="2026-11-13"
        type="build"
      />,
    )
    const cells = screen.getAllByLabelText(/Nov 2026:/)
    expect(cells).toHaveLength(7)
    expect(cells.map((cell) => cell.getAttribute('data-status'))).toEqual([
      'inactive',
      'missed',
      'done',
      'missed',
      'pending',
      'inactive',
      'inactive',
    ])
  })
})

describe('ProgressBar', () => {
  it('clamps and exposes the value', () => {
    const { rerender } = render(<ProgressBar percent={140} label="Goal progress" />)
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100')
    rerender(<ProgressBar percent={-5} label="Goal progress" />)
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
  })
})

describe('SegmentedControl', () => {
  function Harness({ onChange }: { onChange: (value: 'build' | 'break') => void }) {
    const [value, setValue] = useState<'build' | 'break'>('build')
    return (
      <SegmentedControl
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
        options={[
          { value: 'build', label: 'Build a habit', thumbClass: 'bg-primary' },
          { value: 'break', label: 'Break a habit', thumbClass: 'bg-secondary' },
        ]}
      />
    )
  }

  it('marks the selected option and reports changes', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const build = screen.getByRole('button', { name: 'Build a habit' })
    const breakOption = screen.getByRole('button', { name: 'Break a habit' })
    expect(build.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(breakOption)
    expect(onChange).toHaveBeenCalledWith('break')
    expect(breakOption.getAttribute('aria-pressed')).toBe('true')
    expect(build.getAttribute('aria-pressed')).toBe('false')
  })
})
