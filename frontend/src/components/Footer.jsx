import { SCHOOL } from "../config.js";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container d-flex flex-wrap justify-content-between gap-2">
        <span>
          Copyright &copy; {new Date().getFullYear()} {SCHOOL.name}. All Rights Reserved.
        </span>
        <span style={{ paddingRight: "6rem" }}>{SCHOOL.address}</span>
      </div>
    </footer>
  );
}
