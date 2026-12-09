import AuthForm from "./AuthForm";

export default function Register({ onAuthenticated, onSwitch }) {
  return (
    <AuthForm
      mode="register"
      onAuthenticated={onAuthenticated}
      onSwitch={onSwitch}
    />
  );
}
