import { Link } from "react-router-dom";

export default function SpeakerLectureCard({ lecture, editionYear }) {
  const speakerName = lecture.speaker?.name || lecture.speaker_name || "Speaker";
  const imageUrl = lecture.speaker?.imagekit_url;
  const titleText = lecture.title || "To be announced";
  const dateText = lecture.date_time_raw || "Schedule to be announced";
  const year = editionYear || lecture.edition_year;
  const speakerPath = lecture.speaker_id
    ? `/editions/${year}/speakers/${lecture.speaker_id}`
    : `/editions/${year}/schedule`;

  return (
    <div className="hero witten">
      <div className="hero-text" style={{ color: "white", verticalAlign: "top" }}>
        <h1
          style={{
            color: "rgb(233, 190, 0)",
            fontWeight: "lighter",
            marginBottom: 0,
            paddingBottom: 0,
          }}
        >
          {speakerName}
        </h1>
        <p id="about-lecture">
          {speakerName} will be delivering this talk on the topic{" "}
          <em style={{ fontWeight: "bold" }}>&ldquo;{titleText}&rdquo;</em> on {dateText}.
        </p>

        <div className="buttons" id="learn-more-lec-button">
          <Link to={speakerPath} style={{ color: "#ff3864" }} className="type2">
            Learn More
          </Link>
        </div>
      </div>

      {imageUrl && (
        <div className="circleWitten" id="outside">
          <Link to={speakerPath} title={speakerName}>
            <img src={imageUrl} alt={speakerName} loading="lazy" />
          </Link>
        </div>
      )}
    </div>
  );
}
