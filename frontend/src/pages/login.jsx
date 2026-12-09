import AuthForm from "./AuthForm";

export default function Login({ onAuthenticated, onSwitch }) {
  return (
    <AuthForm
      mode="login"
      onAuthenticated={onAuthenticated}
      onSwitch={onSwitch}
    />
  );
}
