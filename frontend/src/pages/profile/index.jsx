import React, { useEffect, useState } from "react";
import Image from "next/image";
import UserLayout from "../../layout/UserLayout";
import DashboardLayout from "../../layout/DashboardLayout";
import { useDispatch, useSelector } from "react-redux";
import { getAboutUser } from "../../config/redux/action/authAction";
import { getAllPosts } from "../../config/redux/action/postAction";
import { bffClient, BASE_URL } from "../../config";
import styles from "./index.module.css";

// Cloudinary URL and old local uploads support
const getFileUrl = (file) => {
  if (!file) {
    return `${BASE_URL.replace(/\/$/, "")}/default.jpg`;
  }

  if (/^https?:\/\//i.test(file)) {
    return file;
  }

  return `${BASE_URL.replace(/\/$/, "")}/${file.replace(/^\/+/, "")}`;
};

function ProfileEditor({ initialProfile, posts }) {
  const dispatch = useDispatch();

  const [userProfile, setUserProfile] = useState(initialProfile);
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);
  const [isEducationModalOpen, setIsEducationModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [inputData, setInputData] = useState({
    company: "",
    position: "",
    years: "",
  });

  const [inputEducation, setInputEducation] = useState({
    school: "",
    degree: "",
    fieldOfStudy: "",
  });

  const userPosts = (posts || []).filter(
    (post) => post.userid?.username === userProfile.userid?.username,
  );

  const handleWorkInputChange = (e) => {
    const { name, value } = e.target;

    setInputData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEducationInputChange = (e) => {
    const { name, value } = e.target;

    setInputEducation((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const updateProfilePicture = async (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    try {
      setIsUploading(true);

      const formData = new FormData();
      formData.append("profile_picture", file);

      await bffClient.post("/user/update-profile-picture", formData);

      await dispatch(getAboutUser()).unwrap();

      window.location.reload();
    } catch (error) {
      console.error("Profile picture update failed:", error);

      alert(error?.response?.data?.message || "Profile picture update failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const updateProfileData = async () => {
    if (!userProfile.userid?.name?.trim()) {
      alert("Please enter your name.");
      return;
    }

    try {
      setIsSaving(true);

      await bffClient.post("/user/update-profile", {
        name: userProfile.userid.name.trim(),
      });

      await bffClient.post("/user/update-profile-data", {
        bio: userProfile.bio || "",
        currentPost: userProfile.currentPost,
        pastWork: userProfile.pastWork || [],
        education: userProfile.education || [],
      });

      await dispatch(getAboutUser()).unwrap();

      alert("Profile updated successfully.");
    } catch (error) {
      console.error("Profile update failed:", error);

      alert(error?.response?.data?.message || "Profile update failed.");
    } finally {
      setIsSaving(false);
    }
  };

  const addWork = () => {
    if (
      !inputData.company.trim() ||
      !inputData.position.trim() ||
      !inputData.years
    ) {
      alert("Please fill in all work details.");
      return;
    }

    const newWork = {
      company: inputData.company.trim(),
      position: inputData.position.trim(),
      years: inputData.years,
    };

    setUserProfile((prev) => ({
      ...prev,
      pastWork: [...(prev.pastWork || []), newWork],
    }));

    setInputData({
      company: "",
      position: "",
      years: "",
    });

    setIsWorkModalOpen(false);
  };

  const addEducation = () => {
    if (
      !inputEducation.school.trim() ||
      !inputEducation.degree.trim() ||
      !inputEducation.fieldOfStudy.trim()
    ) {
      alert("Please fill in all education details.");
      return;
    }

    const newEducation = {
      school: inputEducation.school.trim(),
      degree: inputEducation.degree.trim(),
      fieldOfStudy: inputEducation.fieldOfStudy.trim(),
    };

    setUserProfile((prev) => ({
      ...prev,
      education: [...(prev.education || []), newEducation],
    }));

    setInputEducation({
      school: "",
      degree: "",
      fieldOfStudy: "",
    });

    setIsEducationModalOpen(false);
  };

  return (
    <>
      <div className={styles.container}>
        {/* Profile Header */}
        <section className={styles.profileCard}>
          <div className={styles.coverBanner}>
            <div className={styles.coverPattern}></div>
          </div>

          <div className={styles.profileContent}>
            <div className={styles.profileMain}>
              <div className={styles.avatarWrapper}>
                <Image
                  src={getFileUrl(userProfile.userid.profilePicture)}
                  alt="Profile picture"
                  width={120}
                  height={120}
                  unoptimized
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />

                <label
                  htmlFor="profilePictureUpload"
                  className={styles.avatarOverlay}
                >
                  {isUploading ? "Uploading..." : "Edit Photo"}
                </label>

                <input
                  type="file"
                  id="profilePictureUpload"
                  accept="image/*"
                  hidden
                  disabled={isUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    updateProfilePicture(file);
                    e.target.value = "";
                  }}
                />
              </div>

              <div className={styles.profileInfo}>
                <span className={styles.profileLabel}>MY PROFILE</span>

                <input
                  className={styles.nameEdit}
                  type="text"
                  value={userProfile.userid.name || ""}
                  onChange={(e) => {
                    setUserProfile((prev) => ({
                      ...prev,
                      userid: {
                        ...prev.userid,
                        name: e.target.value,
                      },
                    }));
                  }}
                  placeholder="Your name"
                  maxLength={80}
                />

                <p className={styles.username}>
                  @{userProfile.userid.username}
                </p>

                <textarea
                  className={styles.bioInput}
                  placeholder="Write something about yourself..."
                  value={userProfile.bio || ""}
                  onChange={(e) => {
                    setUserProfile((prev) => ({
                      ...prev,
                      bio: e.target.value,
                    }));
                  }}
                  rows={3}
                  maxLength={500}
                />
              </div>
            </div>

            <div className={styles.profileFooter}>
              <span className={styles.profileHint}>
                Keep your professional profile up to date.
              </span>

              <button
                type="button"
                className={styles.updateProfileBtn}
                onClick={updateProfileData}
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Update Profile"}
              </button>
            </div>
          </div>
        </section>

        {/* Work History and Education */}
        <div className={styles.detailsGrid}>
          {/* Work History */}
          <section className={styles.sectionCard}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>EXPERIENCE</span>
                <h2>Work History</h2>
              </div>

              <div className={styles.sectionIcon}>💼</div>
            </div>

            <div className={styles.historyList}>
              {userProfile.pastWork?.length > 0 ? (
                userProfile.pastWork.map((work, index) => (
                  <div className={styles.historyItem} key={index}>
                    <div className={styles.historyDot}></div>

                    <div>
                      <h3>{work.position}</h3>
                      <p>{work.company}</p>
                      <span>{work.years} years</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className={styles.emptySection}>
                  No work experience added yet.
                </div>
              )}
            </div>

            <button
              type="button"
              className={styles.addWorkButton}
              onClick={() => setIsWorkModalOpen(true)}
            >
              + Add Work Experience
            </button>
          </section>

          {/* Education */}
          <section className={styles.sectionCard}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>QUALIFICATION</span>
                <h2>Education</h2>
              </div>

              <div className={styles.sectionIcon}>🎓</div>
            </div>

            <div className={styles.historyList}>
              {userProfile.education?.length > 0 ? (
                userProfile.education.map((edu, index) => (
                  <div className={styles.historyItem} key={index}>
                    <div className={styles.historyDot}></div>

                    <div>
                      <h3>{edu.degree}</h3>
                      <p>{edu.school}</p>
                      <span>{edu.fieldOfStudy}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className={styles.emptySection}>
                  No education details added yet.
                </div>
              )}
            </div>

            <button
              type="button"
              className={styles.addWorkButton}
              onClick={() => setIsEducationModalOpen(true)}
            >
              + Add Education
            </button>
          </section>
        </div>

        {/* Recent Activity */}
        <section className={styles.activitySection}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionEyebrow}>YOUR POSTS</span>
              <h2>Recent Activity</h2>
            </div>

            <div className={styles.sectionIcon}>📝</div>
          </div>

          {userPosts.length > 0 ? (
            <div className={styles.activityGrid}>
              {userPosts.map((post) => (
                <article key={post._id} className={styles.postCard}>
                  <div className={styles.postHeader}>
                    <div className={styles.smallAvatar}>
                      {(userProfile.userid.name || "U").charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <h3>{userProfile.userid.name}</h3>
                      <span>@{userProfile.userid.username}</span>
                    </div>
                  </div>

                  {post.body && <p className={styles.postBody}>{post.body}</p>}

                  {post.media && (
                    <div className={styles.postMedia}>
                      <Image
                        src={getFileUrl(post.media)}
                        alt="Post attachment"
                        width={600}
                        height={400}
                        unoptimized
                        style={{
                          width: "100%",
                          height: "auto",
                          objectFit: "contain",
                        }}
                      />
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.emptySection}>
              You have not shared any posts yet.
            </div>
          )}
        </section>
      </div>

      {/* Add Work Modal */}
      {isWorkModalOpen && (
        <div
          className={styles.modalOverlay}
          onClick={() => setIsWorkModalOpen(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>Add Work Experience</h2>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setIsWorkModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <input
              className={styles.inputField}
              name="company"
              type="text"
              placeholder="Company name"
              value={inputData.company}
              onChange={handleWorkInputChange}
            />

            <input
              className={styles.inputField}
              name="position"
              type="text"
              placeholder="Your position"
              value={inputData.position}
              onChange={handleWorkInputChange}
            />

            <input
              className={styles.inputField}
              name="years"
              type="number"
              min="0"
              placeholder="Years"
              value={inputData.years}
              onChange={handleWorkInputChange}
            />

            <button
              type="button"
              className={styles.modalSubmit}
              onClick={addWork}
            >
              Add Work
            </button>
          </div>
        </div>
      )}

      {/* Add Education Modal */}
      {isEducationModalOpen && (
        <div
          className={styles.modalOverlay}
          onClick={() => setIsEducationModalOpen(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>Add Education</h2>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setIsEducationModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <input
              className={styles.inputField}
              name="school"
              type="text"
              placeholder="School / College"
              value={inputEducation.school}
              onChange={handleEducationInputChange}
            />

            <input
              className={styles.inputField}
              name="degree"
              type="text"
              placeholder="Degree"
              value={inputEducation.degree}
              onChange={handleEducationInputChange}
            />

            <input
              className={styles.inputField}
              name="fieldOfStudy"
              type="text"
              placeholder="Field of study"
              value={inputEducation.fieldOfStudy}
              onChange={handleEducationInputChange}
            />

            <button
              type="button"
              className={styles.modalSubmit}
              onClick={addEducation}
            >
              Add Education
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default function ProfilePage() {
  const dispatch = useDispatch();

  const authState = useSelector((state) => state.auth);
  const postReducer = useSelector((state) => state.postReducer);

  useEffect(() => {
    dispatch(getAboutUser());
    dispatch(getAllPosts());
  }, [dispatch]);

  if (!authState.user?.userid) {
    return (
      <UserLayout>
        <DashboardLayout>
          <div className={styles.container}>
            <p>Loading profile...</p>
          </div>
        </DashboardLayout>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <ProfileEditor
          key={authState.user.userid._id}
          initialProfile={authState.user}
          posts={postReducer.posts || []}
        />
      </DashboardLayout>
    </UserLayout>
  );
}
