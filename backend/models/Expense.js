
const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema({
  tripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Trip",
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ["Food", "Transport", "Stay", "Shopping", "Other"],
    default: "Other"
  },
  payer: {
    type: String,
    required: true,
    trim: true
  },
  amountPaise: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isSafeInteger,
      message: "Amount must be a whole number of paise."
    }
  },
  participants: {
    type: [String],
    required: true,
    validate: {
      validator: function (value) {
        return value.length > 0;
      },
      message: "At least one participant is required."
    }
  },
  splits: [{
    friendName: {
      type: String,
      required: true
    },
    sharePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Share must be a whole number of paise."
      }
    }
  }],
  splitType: {
    type: String,
    enum: ["equal", "itemized"],
    default: "equal"
  },
  items: [{
    name: {
      type: String,
      required: true
    },
    baseAmountPaise: {
      type: Number,
      required: true,
      min: 0
    },
    gstRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    assignedTo: {
      type: [String],
      required: true
    },
    taxPaise: {
      type: Number,
      default: 0,
      min: 0
    },
    totalPaise: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  paidAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Expense", expenseSchema);
