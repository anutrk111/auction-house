import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SellerLoginPage from '../page';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
  const store: Record<string, string> = {};
  const localStorageMock = {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: jest.fn((key: string) => { delete store[key]; }),
    clear: jest.fn(() => { Object.keys(store).forEach(k => delete store[k]); }),
  };
  Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
});

afterEach(() => {
  delete (global as any).fetch;
});

function getInputs(container: HTMLElement) {
  const inputs = container.querySelectorAll('input');
  return { email: inputs[0], password: inputs[1] };
}

test('renders email and password inputs and submit button', () => {
  const { container } = render(<SellerLoginPage />);
  const inputs = getInputs(container);
  expect(inputs.email).toBeInTheDocument();
  expect(inputs.password).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
});

test('stores token on successful login and redirects', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({ accessToken: 'seller-token', refreshToken: 'seller-refresh' }) });
  const originalHref = window.location.href;
  Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
  const { container } = render(<SellerLoginPage />);
  const inputs = getInputs(container);
  await userEvent.type(inputs.email, 'seller@example.com');
  await userEvent.type(inputs.password, 'Pass1234');
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  await waitFor(() => {
    expect(window.localStorage.setItem).toHaveBeenCalledWith('accessToken', 'seller-token');
    expect(window.location.href).toBe('/seller/properties');
  });
  Object.defineProperty(window, 'location', { value: { href: originalHref }, writable: true });
});

test('shows error on failed login', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: false, json: async () => ({ message: 'Invalid email or password' }) });
  const { container } = render(<SellerLoginPage />);
  const inputs = getInputs(container);
  await userEvent.type(inputs.email, 'bad@example.com');
  await userEvent.type(inputs.password, 'wrong');
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
  await waitFor(() => {
    expect(screen.getByText('Invalid email or password')).toBeInTheDocument();
  });
});
