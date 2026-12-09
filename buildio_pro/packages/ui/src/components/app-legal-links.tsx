import "./app-legal.css";

export function AppLegalLinks({ basePath = "" }: { basePath?: string }) {
  return (
    <nav className="buildio-legal-links" aria-label="Privacy and terms">
      <a href={`${basePath}/privacy-policy`}>Privacy policy</a>
      <a href={`${basePath}/terms-and-conditions`}>Terms and conditions</a>
      <a href="mailto:varunteja007006@gmail.com">Contact</a>
    </nav>
  );
}
