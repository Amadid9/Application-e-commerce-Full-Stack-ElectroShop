// Comparaison : « top clients » calculé en JavaScript (find + reduce) puis avec un pipeline.
require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('../models/Order');

async function demo() {
  await mongoose.connect(process.env.MONGO_URI);

  // Version JavaScript : toutes les commandes sont transférées vers Node.
  console.time('find + reduce');
  const orders = await Order.find({ status: { $in: ['paid', 'shipped'] } }).lean();
  const byUser = orders.reduce((acc, o) => {
    const key = String(o.user);
    acc[key] = acc[key] || { totalSpent: 0, orderCount: 0 };
    acc[key].totalSpent += o.total;
    acc[key].orderCount += 1;
    return acc;
  }, {});
  const top = Object.entries(byUser).sort((a, b) => b[1].totalSpent - a[1].totalSpent).slice(0, 5);
  console.timeEnd('find + reduce');
  console.log(`Documents transférés : ${orders.length}, top 1 :`, top[0]);

  // Version pipeline : MongoDB calcule et ne renvoie que 5 lignes.
  console.time('aggregate');
  const agg = await Order.aggregate([
    { $match: { status: { $in: ['paid', 'shipped'] } } },
    { $group: { _id: '$user', totalSpent: { $sum: '$total' }, orderCount: { $sum: 1 } } },
    { $sort: { totalSpent: -1 } },
    { $limit: 5 },
  ]);
  console.timeEnd('aggregate');
  console.log(`Documents transférés : ${agg.length}, top 1 :`, agg[0]);
}

demo().finally(() => mongoose.disconnect());