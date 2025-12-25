const mongoose = require('mongoose');
const Tour = require('./tourModel');

const reviewSchema = new mongoose.Schema(
  {
    review: {
      type: String,
      required: [true, 'review cannot be empty'],
      trim: true,
      //required: true, // Consider making this required
    },
    rating: {
      type: Number,
      min: 1, // Optional: Set minimum rating
      max: 5, // Optional: Set maximum rating
      // required: true, // Consider making this required
    },
    createdAt: {
      type: Date,
      default: Date.now, // Set default to current date
    },
    tour: {
      type: mongoose.Schema.ObjectId,
      ref: 'Tour',
      required: [true, 'review must belong to a tour'],
    }, // Changed to single ObjectId
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'Users',
      required: [true, 'review must belong to a user'],
    }, // Changed to single ObjectId
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

reviewSchema.index({ tour: 1, user: 1 }, { unique: true });

// Pre-middleware to populate tour and user fields
reviewSchema.pre(/^find/, function (next) {
  this.populate({
    path: 'user',
    select: ['name', 'photo'],
  });
  // .populate({
  //   path: 'tour',
  //   select: 'name',
  // });
  next();
});

reviewSchema.statics.calcAverageRatings = async function (tourId) {
  const stats = await this.aggregate([
    {
      $match: { tour: tourId },
    },
    {
      $group: {
        _id: '$tour',
        nRating: { $sum: 1 },
        avgRating: { $avg: '$rating' },
      },
    },
  ]);
  console.log(stats);
  if (stats.length > 0) {
    await Tour.findByIdAndUpdate(tourId, {
      ratingsAverage: stats[0].avgRating,
      ratingsQuantity: stats[0].nRating,
    });
  } else {
    // No reviews left, reset to default values
    await Tour.findByIdAndUpdate(tourId, {
      ratingsQuantity: 0,
      ratingsAverage: 4.5, // or whatever default you want
    });
  }
};

// Add this single post middleware:
reviewSchema.post(/^findOneAnd/, async function (doc) {
  if (doc) {
    await doc.constructor.calcAverageRatings(doc.tour);
  }
});

//the post middleware does not get access to next()
reviewSchema.post('save', function () {
  this.constructor.calcAverageRatings(this.tour);
});
// Export the model
const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;

// Pre-middleware to populate tour and user fields
// reviewSchema.pre(/^find/, function (next) {
//   this.populate({
//     path: ['tour', 'user'],
//     select: 'name',
//   });
//   next();
// });
///TECHNIQUE ONE
// reviewSchema.pre(/^findOneAnd/, function(next) {
//   // Just store the query, don't execute it yet
//   this._query = this.findOne().clone();
//   next();
// });
// reviewSchema.post(/^findOneAnd/, async function() {
//   // Get the updated document
//   const updatedReview = await this._query;
//   if (updatedReview) {
//     await updatedReview.constructor.calcAverageRatings(updatedReview.tour);
//   }
// });
////TWO
// reviewSchema.pre(/^findOneAnd/, async function(next){
//   this.r = await this.findOne().clone()
//   next()
// })
// reviewSchema.post(/^findOneAnd/, async function(){
//   await this.r.constructor.calcAverageRatings(this.r.tour)
// })

////THREE
// Pre-middleware: Store the tour ID
// reviewSchema.pre(/^findOneAnd/, function(next) {
//   this.findOne().clone()
//     .then(review => {
//       if (review) {
//         this._tourId = review.tour; // Store only what we need
//       }
//       next();
//     })
//     .catch(next); // Proper error handling
// });
// reviewSchema.post(/^findOneAnd/, async function() {
//   if (this._tourId) {
//   console.log(this._tourId)

//     try {
//       await Review.calcAverageRatings(this._tourId);
//     } catch (error) {
//       console.error('Failed to update ratings:', error);
//     }
//   }
//});
