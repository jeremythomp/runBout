import { getAuth } from "@react-native-firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  where,
  collection,
} from "@react-native-firebase/firestore";

const db = getFirestore();

export interface FollowDoc {
  id: string;
  followerId: string;
  followedUserId: string;
  createdAt: Date;
}

/** Deterministic doc id so follow/unfollow is idempotent and easy to query. */
export const buildFollowId = (
  followerId: string,
  followedUserId: string
): string => `${followerId}_${followedUserId}`;

/** Follow another user (organiser). Safe to call multiple times. */
export const followUser = async (followedUserId: string): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }
  if (user.uid === followedUserId) {
    throw new Error("You cannot follow yourself");
  }

  const id = buildFollowId(user.uid, followedUserId);
  const ref = doc(db, "follows", id);
  await setDoc(ref, {
    followerId: user.uid,
    followedUserId,
    createdAt: serverTimestamp(),
  });
};

/** Unfollow a user. No-op if not currently following. */
export const unfollowUser = async (followedUserId: string): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }
  const id = buildFollowId(user.uid, followedUserId);
  const ref = doc(db, "follows", id);
  await deleteDoc(ref);
};

export const isFollowing = async (
  followerId: string,
  followedUserId: string
): Promise<boolean> => {
  if (!followerId || !followedUserId) return false;
  const id = buildFollowId(followerId, followedUserId);
  const snap = await getDoc(doc(db, "follows", id));
  return snap.exists();
};

/** Returns the list of user IDs that follow the given user (used by fan-out trigger). */
export const getFollowerIds = async (
  followedUserId: string
): Promise<string[]> => {
  const followsRef = collection(db, "follows");
  const q = query(followsRef, where("followedUserId", "==", followedUserId));
  const snap = await getDocs(q);
  const ids: string[] = [];
  snap.forEach((d) => {
    const data = d.data();
    if (data?.followerId) ids.push(data.followerId as string);
  });
  return ids;
};

/** Returns the list of user IDs that the given user follows. */
export const getFollowingIds = async (
  followerId: string
): Promise<string[]> => {
  const followsRef = collection(db, "follows");
  const q = query(followsRef, where("followerId", "==", followerId));
  const snap = await getDocs(q);
  const ids: string[] = [];
  snap.forEach((d) => {
    const data = d.data();
    if (data?.followedUserId) ids.push(data.followedUserId as string);
  });
  return ids;
};
