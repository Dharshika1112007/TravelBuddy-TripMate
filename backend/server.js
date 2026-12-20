
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const Trip = require("./models/Trip");
const User = require("./models/User");
const Invitation = require("./models/Invitation");
const Expense = require("./models/Expense");
const Settlement = require("./models/Settlement");
const authRoutes = require("./Routes/authRoutes");
const authMiddleware = require("./middleware/authMiddleware");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api", authMiddleware);

app.get("/", (req, res) => {
  res.send("Arunachal Trip Expense Splitter API is running!");
});

// FIND A TRIP ACCESSIBLE TO THE LOGGED-IN USER
async function getOwnedTrip(tripId, userId) {
  if (!mongoose.isValidObjectId(tripId)) return null;

  return Trip.findOne({
    _id: tripId,
    $or: [
      { createdBy: userId },
      { members: userId }
    ]
  });
}

// SPLIT AN AMOUNT EQUALLY IN PAISE
function splitEqually(totalPaise, participants) {
  const baseShare = Math.floor(totalPaise / participants.length);
  const remainder = totalPaise % participants.length;

  return participants.map((friendName, index) => ({
    friendName,
    sharePaise: baseShare + (index < remainder ? 1 : 0)
  }));
}

// CREATE A TRIP
app.post("/api/trips", async (req, res) => {
  try {
    const { tripName, destination, startDate, endDate, friends } = req.body;

    const trip = new Trip({
      tripName,
      destination,
      startDate,
      endDate,
      friends,
      createdBy: req.userId,
      members: [req.userId]
    });

    const savedTrip = await trip.save();

    res.status(201).json({
      message: "Trip created successfully!",
      trip: savedTrip
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET TRIPS BELONGING TO THE LOGGED-IN USER
app.get("/api/trips", async (req, res) => {
  try {
    const trips = await Trip.find({
      $or: [
        { createdBy: req.userId },
        { members: req.userId }
      ]
    }).sort({ createdAt: -1 });

    res.status(200).json(trips);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// SEND A TRIP INVITATION
app.post("/api/trips/:tripId/invitations", async (req, res) => {
  try {
    const { email } = req.body;

    const trip = await getOwnedTrip(req.params.tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required." });
    }

    const invitedUser = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!invitedUser) {
      return res.status(404).json({
        message: "This user must create an account before being invited."
      });
    }

    if (invitedUser._id.toString() === req.userId.toString()) {
      return res.status(400).json({
        message: "You cannot invite yourself."
      });
    }

    const members = trip.members || [];

    const alreadyMember = members.some(
      member => member.toString() === invitedUser._id.toString()
    );

    if (alreadyMember) {
      return res.status(409).json({
        message: "This user is already a trip member."
      });
    }

    let invitation = await Invitation.findOne({
      tripId: trip._id,
      invitedUser: invitedUser._id
    });

    if (invitation && invitation.status === "pending") {
      return res.status(409).json({
        message: "An invitation is already pending."
      });
    }

    if (invitation && invitation.status === "accepted") {
      return res.status(409).json({
        message: "This invitation has already been accepted."
      });
    }

    if (invitation) {
      invitation.invitedBy = req.userId;
      invitation.status = "pending";
      await invitation.save();
    } else {
      invitation = await Invitation.create({
        tripId: trip._id,
        invitedBy: req.userId,
        invitedUser: invitedUser._id,
        status: "pending"
      });
    }

    res.status(201).json({
      message: "Invitation sent successfully!",
      invitation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET RECEIVED INVITATIONS
app.get("/api/invitations", async (req, res) => {
  try {
    const invitations = await Invitation.find({
      invitedUser: req.userId
    })
      .populate("tripId", "tripName destination startDate endDate")
      .populate("invitedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(invitations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ACCEPT AN INVITATION
app.put("/api/invitations/:invitationId/accept", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.invitationId)) {
      return res.status(400).json({ message: "Invalid invitation ID." });
    }

    const invitation = await Invitation.findOne({
      _id: req.params.invitationId,
      invitedUser: req.userId,
      status: "pending"
    });

    if (!invitation) {
      return res.status(404).json({
        message: "Pending invitation not found."
      });
    }

    const trip = await Trip.findById(invitation.tripId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (!trip.members) {
      trip.members = [];
    }

    const alreadyMember = trip.members.some(
      member => member.toString() === req.userId.toString()
    );

    if (!alreadyMember) {
      trip.members.push(req.userId);
      await trip.save();
    }

    invitation.status = "accepted";
    await invitation.save();

    res.json({
      message: "Invitation accepted successfully!",
      invitation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// REJECT AN INVITATION
app.put("/api/invitations/:invitationId/reject", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.invitationId)) {
      return res.status(400).json({ message: "Invalid invitation ID." });
    }

    const invitation = await Invitation.findOne({
      _id: req.params.invitationId,
      invitedUser: req.userId,
      status: "pending"
    });

    if (!invitation) {
      return res.status(404).json({
        message: "Pending invitation not found."
      });
    }

    invitation.status = "rejected";
    await invitation.save();

    res.json({
      message: "Invitation rejected.",
      invitation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET INVITATIONS SENT FOR A TRIP
app.get("/api/trips/:tripId/invitations", async (req, res) => {
  try {
    const trip = await getOwnedTrip(req.params.tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    const invitations = await Invitation.find({
      tripId: trip._id
    })
      .populate("invitedUser", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(invitations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD AN EXPENSE TO A TRIP
app.post("/api/trips/:tripId/expenses", async (req, res) => {
  try {
    const { tripId } = req.params;
    const { title, category, payer, amountPaise, participants } = req.body;

    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (!title || !payer || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({
        message: "Title, payer and at least one participant are required."
      });
    }

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      return res.status(400).json({
        message: "Amount must be a positive whole number of paise."
      });
    }

    if (new Set(participants).size !== participants.length) {
      return res.status(400).json({
        message: "Duplicate participants are not allowed."
      });
    }

    if (!trip.friends.includes(payer)) {
      return res.status(400).json({
        message: "Payer must belong to this trip."
      });
    }

    if (!participants.every(friend => trip.friends.includes(friend))) {
      return res.status(400).json({
        message: "All participants must belong to this trip."
      });
    }

    const splits = splitEqually(amountPaise, participants);

    const expense = new Expense({
      tripId,
      title,
      category,
      payer,
      amountPaise,
      participants,
      splits,
      splitType: "equal"
    });

    const savedExpense = await expense.save();

    res.status(201).json({
      message: "Expense added successfully!",
      expense: savedExpense
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// CORRECT EXPENSE PARTICIPANTS
app.put("/api/expenses/:expenseId/participants", async (req, res) => {
  try {
    const { expenseId } = req.params;
    const { participants } = req.body;

    if (!mongoose.isValidObjectId(expenseId)) {
      return res.status(400).json({ message: "Invalid expense ID." });
    }

    if (
      !Array.isArray(participants) ||
      participants.length === 0 ||
      new Set(participants).size !== participants.length
    ) {
      return res.status(400).json({ message: "Invalid participants." });
    }

    const expense = await Expense.findById(expenseId);

    if (!expense) {
      return res.status(404).json({ message: "Expense not found." });
    }

    const trip = await getOwnedTrip(expense.tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (expense.splitType !== "equal") {
      return res.status(400).json({
        message: "This correction is only for equally split expenses."
      });
    }

    if (!participants.every(friend => trip.friends.includes(friend))) {
      return res.status(400).json({ message: "Invalid trip members." });
    }

    expense.participants = participants;
    expense.splits = splitEqually(expense.amountPaise, participants);

    await expense.save();

    res.json({
      message: "Expense participants corrected!",
      expense
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET EXPENSES FOR A TRIP
app.get("/api/trips/:tripId/expenses", async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    const expenses = await Expense.find({ tripId }).sort({ createdAt: -1 });

    res.status(200).json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CALCULATE ITEMIZED EXPENSE
function calculateItemizedExpense(items) {
  const balances = {};

  const calculatedItems = items.map(item => {
    const taxPaise = Math.round(
      item.baseAmountPaise * item.gstRate / 100
    );

    const totalPaise = item.baseAmountPaise + taxPaise;
    const baseShare = Math.floor(totalPaise / item.assignedTo.length);
    const remainder = totalPaise % item.assignedTo.length;

    item.assignedTo.forEach((friendName, index) => {
      if (!balances[friendName]) balances[friendName] = 0;

      balances[friendName] += baseShare + (index < remainder ? 1 : 0);
    });

    return {
      ...item,
      taxPaise,
      totalPaise
    };
  });

  const splits = Object.entries(balances).map(([friendName, sharePaise]) => ({
    friendName,
    sharePaise
  }));

  const amountPaise = calculatedItems.reduce(
    (total, item) => total + item.totalPaise,
    0
  );

  return { calculatedItems, splits, amountPaise };
}

// ADD ITEMIZED RESTAURANT EXPENSE
app.post("/api/trips/:tripId/itemized-expenses", async (req, res) => {
  try {
    const { tripId } = req.params;
    const { title, payer, items } = req.body;

    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (!title || !payer || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Title, payer and at least one item are required."
      });
    }

    if (!trip.friends.includes(payer)) {
      return res.status(400).json({
        message: "Payer must be a member of this trip."
      });
    }

    for (const item of items) {
      if (
        !item.name ||
        !Number.isSafeInteger(item.baseAmountPaise) ||
        item.baseAmountPaise < 0 ||
        !Number.isFinite(item.gstRate) ||
        item.gstRate < 0 ||
        item.gstRate > 100 ||
        !Array.isArray(item.assignedTo) ||
        item.assignedTo.length === 0 ||
        new Set(item.assignedTo).size !== item.assignedTo.length
      ) {
        return res.status(400).json({
          message: "Invalid item details."
        });
      }

      if (!item.assignedTo.every(friend => trip.friends.includes(friend))) {
        return res.status(400).json({
          message: "All assigned friends must belong to this trip."
        });
      }
    }

    const { calculatedItems, splits, amountPaise } =
      calculateItemizedExpense(items);

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      return res.status(400).json({
        message: "Invalid total bill amount."
      });
    }

    const participants = [
      ...new Set(calculatedItems.flatMap(item => item.assignedTo))
    ];

    const expense = new Expense({
      tripId,
      title,
      category: "Food",
      payer,
      amountPaise,
      participants,
      splits,
      splitType: "itemized",
      items: calculatedItems
    });

    await expense.save();

    res.status(201).json({
      message: "Itemized restaurant bill saved successfully!",
      expense
    });
  } catch (error) {
    console.error("Itemized expense error:", error);
    res.status(500).json({ message: "Server error." });
  }
});

// RECORD PARTIAL OR FULL SETTLEMENT
app.post("/api/trips/:tripId/settlements", async (req, res) => {
  try {
    const { tripId } = req.params;
    const { from, to, amountPaise } = req.body;

    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (
      !from ||
      !to ||
      from === to ||
      !Number.isSafeInteger(amountPaise) ||
      amountPaise <= 0
    ) {
      return res.status(400).json({
        message: "Enter valid payer, receiver and payment amount."
      });
    }

    if (!trip.friends.includes(from) || !trip.friends.includes(to)) {
      return res.status(400).json({
        message: "Both friends must belong to this trip."
      });
    }

    const expenses = await Expense.find({ tripId });
    const previousSettlements = await Settlement.find({ tripId });
    const balances = {};

    trip.friends.forEach(friend => {
      balances[friend] = 0;
    });

    expenses.forEach(expense => {
      balances[expense.payer] += expense.amountPaise;

      expense.splits.forEach(split => {
        balances[split.friendName] -= split.sharePaise;
      });
    });

    previousSettlements.forEach(payment => {
      balances[payment.from] += payment.amountPaise;
      balances[payment.to] -= payment.amountPaise;
    });

    if (balances[from] >= 0 || balances[to] <= 0) {
      return res.status(400).json({
        message: "This payment does not match an outstanding debt."
      });
    }

    const maximumPayment = Math.min(-balances[from], balances[to]);

    if (amountPaise > maximumPayment) {
      return res.status(400).json({
        message: `Maximum remaining payment is ${(maximumPayment / 100).toFixed(2)}.`
      });
    }

    const settlement = new Settlement({
      tripId,
      from,
      to,
      amountPaise
    });

    await settlement.save();

    res.status(201).json({
      message: "Payment recorded successfully!",
      settlement
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET SETTLEMENT HISTORY
app.get("/api/trips/:tripId/settlements", async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    const settlements = await Settlement.find({ tripId })
      .sort({ paidAt: -1 });

    res.status(200).json(settlements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DEBUG EXPENSES
app.get("/api/trips/:tripId/debug-expenses", async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    const expenses = await Expense.find({ tripId }).lean();

    res.json(expenses.map(expense => ({
      _id: expense._id,
      title: expense.title,
      payer: expense.payer,
      amountPaise: expense.amountPaise,
      splitType: expense.splitType,
      splits: expense.splits,
      items: expense.items
    })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET TRIP BALANCES AND MINIMUM SETTLEMENTS
app.get("/api/trips/:tripId/balances", async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await getOwnedTrip(tripId, req.userId);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found." });
    }

    const expenses = await Expense.find({ tripId });
    const recordedSettlements = await Settlement.find({ tripId });
    const balances = {};

    trip.friends.forEach(friend => {
      balances[friend] = {
        friendName: friend,
        paidPaise: 0,
        sharePaise: 0,
        netPaise: 0
      };
    });

    let totalSpentPaise = 0;

    expenses.forEach(expense => {
      totalSpentPaise += expense.amountPaise;

      if (balances[expense.payer]) {
        balances[expense.payer].paidPaise += expense.amountPaise;
      }

      expense.splits.forEach(split => {
        if (balances[split.friendName]) {
          balances[split.friendName].sharePaise += split.sharePaise;
        }
      });
    });

    recordedSettlements.forEach(payment => {
      if (balances[payment.from]) {
        balances[payment.from].netPaise += payment.amountPaise;
      }

      if (balances[payment.to]) {
        balances[payment.to].netPaise -= payment.amountPaise;
      }
    });

    const friendBalances = Object.values(balances).map(friend => ({
      ...friend,
      netPaise:
        friend.paidPaise -
        friend.sharePaise +
        friend.netPaise
    }));

    const creditors = friendBalances
      .filter(friend => friend.netPaise > 0)
      .map(friend => ({
        friendName: friend.friendName,
        amountPaise: friend.netPaise
      }));

    const debtors = friendBalances
      .filter(friend => friend.netPaise < 0)
      .map(friend => ({
        friendName: friend.friendName,
        amountPaise: -friend.netPaise
      }));

    const settlements = [];
    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const amountPaise = Math.min(
        debtors[i].amountPaise,
        creditors[j].amountPaise
      );

      settlements.push({
        from: debtors[i].friendName,
        to: creditors[j].friendName,
        amountPaise
      });

      debtors[i].amountPaise -= amountPaise;
      creditors[j].amountPaise -= amountPaise;

      if (debtors[i].amountPaise === 0) i++;
      if (creditors[j].amountPaise === 0) j++;
    }

    res.status(200).json({
      tripName: trip.tripName,
      destination: trip.destination,
      totalSpentPaise,
      friends: friendBalances,
      settlements,
      recordedSettlements
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CONNECT TO MONGODB AND START SERVER
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");

    app.listen(process.env.PORT || 5000, () => {
      console.log(`Server running on port ${process.env.PORT || 5000}`);
    });
  })
  .catch(error => {
    console.error("MongoDB connection failed:", error.message);
  });
