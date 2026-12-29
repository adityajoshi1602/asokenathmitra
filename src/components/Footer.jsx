import "../styles/footer.css";

export default function Footer({ credits, contactEmail }) {
  return (
    <div id="page-three" className="page-section page-three">
      <footer>
        <div className="footer-bottom">
          <p title={credits || "Designed by Ayush Ashray Nishad, Rajnish Kumar Jha and Shivam Singh Aswal"}>
            In the loving memory of Professor Asoke Nath Mitra.
          </p>
          <p>
            {contactEmail ? (
              <span>{contactEmail}</span>
            ) : (
              <>
                For queries, contact&nbsp;
                <span className="footer-contact-link">aalok.misra[at]ph[dot]iitr[dot]ac[dot]in</span>.
              </>
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
