import { SCHOOL } from "../config.js";

export default function Footer() {
  return (
    <footer className="site-footer" style={{ paddingBottom: "4.5rem" }}>
      <div className="container d-flex flex-wrap justify-content-between gap-2">
        <span>
          Copyright &copy; {new Date().getFullYear()} {SCHOOL.name}. All Rights Reserved.
        </span>
        <span>{SCHOOL.address}</span>
      </div>
    </footer>
  );
}
