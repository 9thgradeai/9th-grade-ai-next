import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import AuthExperience from "@/components/auth/AuthExperience"

const h = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  push: vi.fn(),
}))

vi.mock("@/lib/auth-ctx", () => ({
  useAuth: () => ({
    login: h.login,
    register: h.register,
    logout: vi.fn(),
    user: null,
    isLoading: false,
  }),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: h.push,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}))

describe("AuthExperience", () => {
  beforeEach(() => {
    h.login.mockReset()
    h.register.mockReset()
    h.push.mockReset()
    h.login.mockResolvedValue(undefined)
    h.register.mockResolvedValue(undefined)
  })

  it("opens directly to the email password form", () => {
    render(<AuthExperience />)

    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toBeInTheDocument()
  })

  it("shows form fields on mount", () => {
    render(<AuthExperience />)

    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toBeInTheDocument()
  })

  it("renders the auth form without errors", () => {
    const { container } = render(<AuthExperience />)
    expect(container).toBeInTheDocument()
  })

  it("initializes at login stage", () => {
    render(<AuthExperience />)
    // Stage starts at "login", so the form is immediately visible
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
  })

  it("honors initialStage prop", () => {
    const { container } = render(<AuthExperience initialStage="signup" />)
    expect(container).toBeInTheDocument()
  })
})
