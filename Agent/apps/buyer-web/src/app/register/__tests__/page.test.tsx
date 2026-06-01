import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '../page';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
});

afterEach(() => {
  delete (global as any).fetch;
});

function getInputs(container: HTMLElement) {
  const inputs = container.querySelectorAll('input');
  return {
    fullName: inputs[0],
    email: inputs[1],
    phone: inputs[2],
    password: inputs[3],
    confirmPassword: inputs[4],
  };
}

test('renders all 5 input fields and submit button', () => {
  const { container } = render(<RegisterPage />);
  const inputs = getInputs(container);
  expect(inputs.fullName).toBeInTheDocument();
  expect(inputs.email).toBeInTheDocument();
  expect(inputs.phone).toBeInTheDocument();
  expect(inputs.password).toBeInTheDocument();
  expect(inputs.confirmPassword).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
});

test('shows error when passwords do not match', async () => {
  const { container } = render(<RegisterPage />);
  const inputs = getInputs(container);
  await userEvent.type(inputs.fullName, 'Test User');
  await userEvent.type(inputs.email, 'test@example.com');
  await userEvent.type(inputs.phone, '+911234567890');
  await userEvent.type(inputs.password, 'Pass1234');
  await userEvent.type(inputs.confirmPassword, 'DifferentPass');
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

test('calls fetch with correct payload on valid submit and redirects', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({}) });
  const { container } = render(<RegisterPage />);
  const inputs = getInputs(container);
  await userEvent.type(inputs.fullName, 'Test User');
  await userEvent.type(inputs.email, 'test@example.com');
  await userEvent.type(inputs.phone, '+911234567890');
  await userEvent.type(inputs.password, 'Pass1234');
  await userEvent.type(inputs.confirmPassword, 'Pass1234');
  const originalHref = window.location.href;
  Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  await waitFor(() => {
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/register'),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: expect.stringContaining('"email":"test@example.com"'),
      }),
    );
  });
  expect(window.location.href).toBe('/login');
  Object.defineProperty(window, 'location', { value: { href: originalHref }, writable: true });
});

test('displays error message when API returns error', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: false, json: async () => ({ message: 'Email taken' }) });
  const { container } = render(<RegisterPage />);
  const inputs = getInputs(container);
  await userEvent.type(inputs.fullName, 'Test User');
  await userEvent.type(inputs.email, 'taken@example.com');
  await userEvent.type(inputs.phone, '+911234567890');
  await userEvent.type(inputs.password, 'Pass1234');
  await userEvent.type(inputs.confirmPassword, 'Pass1234');
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  await waitFor(() => {
    expect(screen.getByText('Email taken')).toBeInTheDocument();
  });
});

test('disables button while loading', async () => {
  let resolvePromise: any;
  (fetch as jest.Mock).mockReturnValue(new Promise((resolve) => { resolvePromise = resolve; }));
  const { container } = render(<RegisterPage />);
  const inputs = getInputs(container);
  await userEvent.type(inputs.fullName, 'Test User');
  await userEvent.type(inputs.email, 'a@b.com');
  await userEvent.type(inputs.phone, '+911234567890');
  await userEvent.type(inputs.password, 'Pass1234');
  await userEvent.type(inputs.confirmPassword, 'Pass1234');
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
  resolvePromise({ ok: true, json: async () => ({}) });
});
