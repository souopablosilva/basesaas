import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return <SignInForm googleEnabled={googleEnabled} />;
}
