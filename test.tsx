// const SPORTS_OPTIONS = [
//   {
//     id: "basketball",
//     sport: "Basketball",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Basketball.png")} />
//     ),
//   },
//   {
//     id: "tennis",
//     sport: "Tennis",
//     icon: <Image source={require("@/assets/images/icons/sports/Tennis.png")} />,
//   },
//   {
//     id: "running",
//     sport: "Running",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Running.png")} />
//     ),
//   },
//   {
//     id: "volleyball",
//     sport: "Volleyball",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Volleyball.png")} />
//     ),
//   },
//   {
//     id: "football",
//     sport: "Football",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Football.png")} />
//     ),
//   },
//   {
//     id: "cricket",
//     sport: "Cricket",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Cricket.png")} />
//     ),
//   },
//   {
//     id: "skating",
//     sport: "Skating",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Skating.png")} />
//     ),
//   },
//   {
//     id: "roadtennis",
//     sport: "Road Tennis",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/RoadTennis.png")} />
//     ),
//   },
//   {
//     id: "hockey",
//     sport: "Hockey",
//     icon: <Image source={require("@/assets/images/icons/sports/Hockey.png")} />,
//   },
//   {
//     id: "hiking",
//     sport: "Hiking",
//     icon: <Image source={require("@/assets/images/icons/sports/Hiking.png")} />,
//   },
//   {
//     id: "pickleball",
//     sport: "Pickle Ball",
//     icon: (
//       <Image source={require("@/assets/images/icons/sports/Pickleball.png")} />
//     ),
//   },
//   {
//     id: "circuit-training",
//     sport: "Circuit Training",
//     icon: (
//       <Image
//         source={require("@/assets/images/icons/sports/CircuitTraining.png")}
//       />
//     ),
//   },
// ];

//   const [selectedSports, setSelectedSports] = useState<string[]>([]);
//   const [loading, setLoading] = useState(false);

//   const toggleSport = (sport: string) => {
//     setSelectedSports((prev) =>
//       prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport]
//     );
//   };

//   const saveSportsToProfile = async () => {
//     if (selectedSports.length === 0) {
//       Alert.alert("Please select at least one sport you're interested in.");
//       return;
//     }

//     setLoading(true);
//     try {
//       const auth = getAuth();
//       const user = auth.currentUser;

//       if (!user) {
//         Alert.alert("Error", "No user found. Please try logging in again.");
//         return;
//       }

//       const db = getFirestore();
//       await updateDoc(doc(db, "users", user.uid), {
//         selectedSports,
//         onboardingCompleted: true,
//         updatedAt: new Date(),
//       });

//       // Navigate to home screen
//       router.replace("/home");
//     } catch (error) {
//       console.error("Error saving sports:", error);
//       Alert.alert(
//         "Error",
//         "Failed to save your preferences. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };