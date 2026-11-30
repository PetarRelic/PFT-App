import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { renderWithI18n } from '../test/renderWithI18n';
import { AuthScreen } from './AuthScreen';

async function submitSignUp(signUp: (email: string, password: string) => Promise<void>, language: 'en' | 'sr-Latn' = 'en') {
  await renderWithI18n(<AuthScreen signUp={signUp} logIn={vi.fn()} />, language);
  await userEvent.type(screen.getByRole('textbox'), 'petar@mail.com');
  await userEvent.type(document.querySelector('input[type=password]') as HTMLInputElement, 'short');
  await userEvent.click(screen.getAllByRole('button', { name: language === 'en' ? 'Create account' : 'Napravi nalog' }).at(-1) as HTMLElement);
}

describe('AuthScreen', () => {
  it('ACC-01b: an email with an account shows the message from the spec', async () => {
    await submitSignUp(vi.fn(async () => Promise.reject(new ApiError(409, 'EMAIL_TAKEN'))));

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists');
  });

  it('ACC-01c: a short password shows the allowed length', async () => {
    await submitSignUp(vi.fn(async () =>
      Promise.reject(new ApiError(400, 'INVALID_INPUT', [{ rule: 'LENGTH', field: 'password', min: 10, max: 128 }])),
    ));

    expect(await screen.findByText('The password needs 10 to 128 characters')).toBeInTheDocument();
  });

  it('ACC-01e: a bad email is marked on the email field, in Serbian too', async () => {
    await submitSignUp(vi.fn(async () => Promise.reject(new ApiError(400, 'INVALID_INPUT', [{ rule: 'FORMAT', field: 'email' }]))), 'sr-Latn');

    expect(await screen.findByText('Unesi ispravan imejl')).toBeInTheDocument();
  });

  it('ACC-02b: wrong credentials show one message that does not say which was wrong', async () => {
    const logIn = vi.fn(async () => Promise.reject(new ApiError(401, 'BAD_CREDENTIALS')));
    await renderWithI18n(<AuthScreen signUp={vi.fn()} logIn={logIn} />);

    await userEvent.click(screen.getByRole('tab', { name: 'Log in' }));
    await userEvent.type(screen.getByLabelText('Email'), 'petar@mail.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
  });

  it('ACC-02c: a blocked login says to try again in 15 minutes', async () => {
    const logIn = vi.fn(async () => Promise.reject(new ApiError(429, 'TOO_MANY_ATTEMPTS')));
    await renderWithI18n(<AuthScreen signUp={vi.fn()} logIn={logIn} />);

    await userEvent.click(screen.getByRole('tab', { name: 'Log in' }));
    await userEvent.type(screen.getByLabelText('Email'), 'petar@mail.com');
    await userEvent.type(screen.getByLabelText('Password'), 'squat-every-day');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Try again in 15 minutes');
  });

  it('PRF-06c: sign-up links to the disclaimer', async () => {
    await renderWithI18n(<AuthScreen signUp={vi.fn()} logIn={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'disclaimer' }));

    expect(screen.getByRole('heading', { name: 'Please read before you start' })).toBeInTheDocument();
  });

  it('PRIV-02b: sign-up says it accepts the privacy notice and links to it', async () => {
    await renderWithI18n(<AuthScreen signUp={vi.fn()} logIn={vi.fn()} />);

    expect(screen.getByRole('link', { name: 'privacy notice' })).toHaveAttribute('href', '/privacy');
  });
});
