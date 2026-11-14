import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button.tsx'
import { Input } from './Input.tsx'
import { Sticker } from './Sticker.tsx'

describe('Button', () => {
  it('is a non-submitting button by default and calls onClick', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button.getAttribute('type')).toBe('button')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('applies the variant colour', () => {
    render(<Button variant="primary">Go</Button>)
    expect(screen.getByRole('button').className).toContain('bg-primary')
  })

  it('shows the loading label and blocks clicks while loading', () => {
    const onClick = vi.fn()
    render(
      <Button loading loadingLabel="Saving..." onClick={onClick}>
        Save
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Saving...' })
    expect(button.hasAttribute('disabled')).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Input', () => {
  it('marks invalid fields for assistive tech and styling', () => {
    render(<Input aria-label="Email" invalid />)
    const input = screen.getByLabelText('Email')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.className).toContain('border-danger')
  })
})

describe('Sticker', () => {
  it('tilts build and break stickers in opposite directions', () => {
    render(
      <>
        <Sticker tone="build">build</Sticker>
        <Sticker tone="break">break</Sticker>
      </>,
    )
    expect(screen.getByText('build').style.getPropertyValue('--tilt')).toBe('-3deg')
    expect(screen.getByText('break').style.getPropertyValue('--tilt')).toBe('3deg')
  })
})
